import { sql } from 'drizzle-orm';
import type { DatabaseTransaction } from '@wyatt/db';
import type { ExecutionContext } from '@wyatt/kernel';
import type {
  AssessWorkplaceDeviceIncidentInput, RegisterWorkplaceDeviceInput, WorkplaceDeviceIncidentRepository,
  WorkplaceDeviceIncident, WorkplaceDeviceIncidentStatus,
} from '../application/workplace-device-incident.ts';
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
      SELECT organization_id, asset_reference, assigned_principal_id, ${context.now}
      FROM access.workplace_devices
      WHERE organization_id = ${context.organizationId}::uuid AND asset_reference = ${assetReference}
        AND assigned_principal_id = ${context.principal.id} AND registered_at <= ${context.now}
      RETURNING id
    `);
    return result.rows[0]?.id;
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
