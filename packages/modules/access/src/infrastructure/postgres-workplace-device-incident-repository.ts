import { sql } from 'drizzle-orm';
import type { DatabaseTransaction } from '@wyatt/db';
import type { ExecutionContext } from '@wyatt/kernel';
import type {
  AssessWorkplaceDeviceIncidentInput, RegisterWorkplaceDeviceInput, WorkplaceDeviceIncidentRepository,
  WorkplaceDeviceIncident, WorkplaceDeviceIncidentStatus, ReceiveWorkplaceDeviceInput, WorkplaceDeviceInventory,
} from '../application/workplace-device-incident.ts';
import { workerAccessIsActive } from './postgres-worker-access-separation-repository.ts';
import { PostgresJoinerAccessRepository } from './postgres-joiner-access-repository.ts';

export class PostgresWorkplaceDeviceIncidentRepository implements WorkplaceDeviceIncidentRepository {
  constructor(private readonly transaction: DatabaseTransaction) {}

  async register(context: ExecutionContext, input: RegisterWorkplaceDeviceInput) {
    const result = await this.transaction.execute(sql`
      INSERT INTO access.workplace_devices (organization_id, asset_reference, assigned_principal_id, registered_at, registered_by)
      VALUES (${context.organizationId}::uuid, ${input.assetReference}, ${input.assignedPrincipalId}, ${context.now}, ${context.principal.id})
      ON CONFLICT (organization_id, asset_reference) DO NOTHING
      RETURNING asset_reference
    `);
    return result.rows.length > 0;
  }

  async report(context: ExecutionContext, assetReference: string) {
    const result = await this.transaction.execute<{ id: string }>(sql`
      INSERT INTO access.workplace_device_incidents (organization_id, asset_reference, reporting_principal_id, reported_at)
      SELECT device.organization_id, device.asset_reference, device.assigned_principal_id, ${context.now}
      FROM access.workplace_devices device
      WHERE device.organization_id = ${context.organizationId}::uuid AND device.asset_reference = ${assetReference}
        AND device.assigned_principal_id = ${context.principal.id} AND device.registered_at <= ${context.now}
        AND NOT EXISTS (SELECT 1 FROM access.workplace_device_returns returned
          WHERE returned.organization_id = device.organization_id AND returned.asset_reference = device.asset_reference)
      RETURNING id
    `);
    return result.rows[0]?.id;
  }

  async confirmReceipt(context: ExecutionContext, assetReference: string) {
    const result = await this.transaction.execute(sql`
      WITH assignment AS (
        SELECT device.organization_id, device.asset_reference
        FROM access.workplace_devices device
        WHERE device.organization_id = ${context.organizationId}::uuid AND device.asset_reference = ${assetReference}
          AND device.assigned_principal_id = ${context.principal.id} AND device.registered_at <= ${context.now}
          AND ${workerAccessIsActive(context.organizationId, context.principal.id, context.now)}
          AND NOT EXISTS (SELECT 1 FROM access.workplace_device_returns returned
            WHERE returned.organization_id = device.organization_id AND returned.asset_reference = device.asset_reference)
      ), recorded AS (
        INSERT INTO access.workplace_device_receipts (organization_id, asset_reference, confirmed_at)
        SELECT organization_id, asset_reference, ${context.now} FROM assignment
        ON CONFLICT (organization_id, asset_reference) DO NOTHING
      )
      SELECT asset_reference FROM assignment
    `);
    return result.rows.length > 0;
  }

  async receiveReturn(context: ExecutionContext, input: ReceiveWorkplaceDeviceInput) {
    const result = await this.transaction.execute(sql`
      INSERT INTO access.workplace_device_returns
        (organization_id, asset_reference, former_custodian_principal_id, custody_location, disposition, received_at, received_by)
      SELECT device.organization_id, device.asset_reference, device.assigned_principal_id,
        ${input.custodyLocation}, ${input.disposition}, ${context.now}, ${context.principal.id}
      FROM access.workplace_devices device
      JOIN access.worker_access_separations separation
        ON separation.organization_id = device.organization_id AND separation.worker_principal_id = device.assigned_principal_id
      WHERE device.organization_id = ${context.organizationId}::uuid AND device.asset_reference = ${input.assetReference}
        AND device.registered_at <= ${context.now} AND separation.effective_at <= ${context.now}
        AND separation.recorded_at <= ${context.now}
      ON CONFLICT (organization_id, asset_reference) DO NOTHING
      RETURNING asset_reference
    `);
    return result.rows.length > 0;
  }

  async findInventory(context: ExecutionContext, assetReference: string): Promise<WorkplaceDeviceInventory | undefined> {
    const result = await this.transaction.execute<{
      principalId: string; location: string | null; disposition: ReceiveWorkplaceDeviceInput['disposition'] | null; receivedAt: Date | string | null;
      custodyConfirmedAt: Date | string | null;
    }>(sql`
      SELECT device.assigned_principal_id AS "principalId", returned.custody_location AS location, returned.disposition,
        returned.received_at AS "receivedAt", receipt.confirmed_at AS "custodyConfirmedAt"
      FROM access.workplace_devices device
      LEFT JOIN access.workplace_device_returns returned
        ON returned.organization_id = device.organization_id AND returned.asset_reference = device.asset_reference
        AND returned.received_at <= ${context.now}
      LEFT JOIN access.workplace_device_receipts receipt
        ON receipt.organization_id = device.organization_id AND receipt.asset_reference = device.asset_reference
        AND receipt.confirmed_at <= ${context.now}
      WHERE device.organization_id = ${context.organizationId}::uuid AND device.asset_reference = ${assetReference}
        AND device.registered_at <= ${context.now}
    `);
    const row = result.rows[0];
    if (!row) return undefined;
    if (row.location && row.disposition && row.receivedAt) {
      return { assetReference, custody: { kind: 'organization', location: row.location },
        disposition: row.disposition, receivedAt: new Date(row.receivedAt) };
    }
    return { assetReference, custody: { kind: 'assigned', principalId: row.principalId }, disposition: 'in_use',
      ...(row.custodyConfirmedAt ? { custodyConfirmedAt: new Date(row.custodyConfirmedAt) } : {}) };
  }

  async assess(context: ExecutionContext, input: AssessWorkplaceDeviceIncidentInput) {
    const incident = await this.transaction.execute<{ reporter: string }>(sql`
      SELECT reporting_principal_id AS reporter FROM access.workplace_device_incidents
      WHERE organization_id = ${context.organizationId}::uuid AND id = ${input.incidentId}::uuid
        AND reported_at <= ${context.now} AND assessed_at IS NULL
      FOR UPDATE
    `);
    const row = incident.rows[0];
    if (!row) return false;
    const access = new PostgresJoinerAccessRepository(this.transaction);
    const activeEntitlements = new Set(await access.listEntitlements(context, row.reporter));
    if (input.responseEntitlements.some(entitlement => !activeEntitlements.has(entitlement))) return false;
    const result = await this.transaction.execute(sql`
      UPDATE access.workplace_device_incidents SET assessed_at = ${context.now}, assessed_by = ${context.principal.id},
        response_entitlements = ARRAY(SELECT jsonb_array_elements_text(${JSON.stringify(input.responseEntitlements)}::jsonb))
      WHERE organization_id = ${context.organizationId}::uuid AND id = ${input.incidentId}::uuid
      RETURNING id
    `);
    return result.rows.length > 0;
  }

  async findOwn(context: ExecutionContext, id: string) {
    const result = await this.transaction.execute<WorkplaceDeviceIncidentStatus>(sql`
      SELECT id AS "incidentId", asset_reference AS "assetReference",
        CASE WHEN assessed_at <= ${context.now} THEN 'assessed' ELSE 'reported' END AS status
      FROM access.workplace_device_incidents
      WHERE organization_id = ${context.organizationId}::uuid AND id = ${id}::uuid
        AND reporting_principal_id = ${context.principal.id} AND reported_at <= ${context.now}
    `);
    return result.rows[0];
  }

  async findForResponse(context: ExecutionContext, id: string) {
    const result = await this.transaction.execute<WorkplaceDeviceIncident>(sql`
      SELECT id AS "incidentId", asset_reference AS "assetReference",
        CASE WHEN assessed_at <= ${context.now} THEN 'assessed' ELSE 'reported' END AS status,
        CASE WHEN assessed_at <= ${context.now} THEN response_entitlements END AS "responseEntitlements"
      FROM access.workplace_device_incidents
      WHERE organization_id = ${context.organizationId}::uuid AND id = ${id}::uuid
        AND reported_at <= ${context.now}
    `);
    return result.rows[0];
  }
}
