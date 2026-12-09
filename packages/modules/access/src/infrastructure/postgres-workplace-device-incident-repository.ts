import { sql } from 'drizzle-orm';
import type { DatabaseTransaction } from '@wyatt/db';
import type { ExecutionContext } from '@wyatt/kernel';
import type {
  AssessWorkplaceDeviceIncidentInput, RegisterWorkplaceDeviceInput, WorkplaceDeviceIncidentRepository,
  WorkplaceDeviceIncident, WorkplaceDeviceIncidentStatus, ReceiveWorkplaceDeviceInput, WorkplaceDeviceInventory,
  WorkplaceDeviceReturnStatus, ReportWorkplaceDeviceHandoffInput,
  AcknowledgeOwnWorkplaceDeviceHandoffInput, ReportOwnWorkplaceDeviceHandoffDiscrepancyInput,
} from '../application/workplace-device-incident.ts';
import { workerAccessIsActive } from './postgres-worker-access-separation-repository.ts';
import { PostgresJoinerAccessRepository } from './postgres-joiner-access-repository.ts';

export class PostgresWorkplaceDeviceIncidentRepository implements WorkplaceDeviceIncidentRepository {
  constructor(private readonly transaction: DatabaseTransaction) {}

  async reportHandoff(context: ExecutionContext, input: ReportWorkplaceDeviceHandoffInput) {
    const result = await this.transaction.execute(sql`
      INSERT INTO access.workplace_device_handoff_reports
        (organization_id, asset_reference, handoff_reference, serial_number, reported_at, reported_by)
      SELECT device.organization_id, device.asset_reference, ${input.handoffReference}, ${input.serialNumber},
        ${context.now}, ${context.principal.id}
      FROM access.workplace_devices device
      WHERE device.organization_id = ${context.organizationId}::uuid
        AND device.asset_reference = ${input.assetReference}
        AND device.registered_at <= ${context.now}
        AND NOT EXISTS (
          SELECT 1 FROM access.workplace_device_receipts receipt
          WHERE receipt.organization_id = device.organization_id
            AND receipt.asset_reference = device.asset_reference
            AND receipt.confirmed_at <= ${context.now}
        )
      ON CONFLICT (organization_id, asset_reference) DO NOTHING
      RETURNING asset_reference
    `);
    return result.rows.length > 0;
  }

  async acknowledgeOwnHandoff(context: ExecutionContext, input: AcknowledgeOwnWorkplaceDeviceHandoffInput) {
    const result = await this.transaction.execute(sql`
      WITH matching_assignment AS (
        SELECT device.organization_id, device.asset_reference
        FROM access.workplace_devices device
        JOIN access.workplace_device_handoff_reports handoff USING (organization_id, asset_reference)
        WHERE device.organization_id = ${context.organizationId}::uuid
          AND device.asset_reference = ${input.assetReference}
          AND device.assigned_principal_id = ${context.principal.id}
          AND device.registered_at <= ${context.now}
          AND handoff.reported_at <= ${context.now}
          AND handoff.serial_number = ${input.serialNumber}
          AND NOT EXISTS (SELECT 1 FROM access.workplace_device_handoff_disputes dispute
            WHERE dispute.organization_id = device.organization_id AND dispute.asset_reference = device.asset_reference
              AND dispute.reported_at <= ${context.now})
      ), acknowledgement AS (
        INSERT INTO access.workplace_device_handoff_acknowledgements
          (organization_id, asset_reference, serial_number, acknowledged_at, acknowledged_by)
        SELECT organization_id, asset_reference, ${input.serialNumber}, ${context.now}, ${context.principal.id}
        FROM matching_assignment ON CONFLICT (organization_id, asset_reference) DO NOTHING
        RETURNING organization_id, asset_reference
      ), receipt AS (
        INSERT INTO access.workplace_device_receipts (organization_id, asset_reference, confirmed_at)
        SELECT organization_id, asset_reference, ${context.now} FROM matching_assignment
        ON CONFLICT (organization_id, asset_reference) DO NOTHING
        RETURNING organization_id, asset_reference
      )
      SELECT 1 FROM acknowledgement
      UNION ALL
      SELECT 1 FROM matching_assignment assignment
      JOIN access.workplace_device_handoff_acknowledgements acknowledgement USING (organization_id, asset_reference)
      WHERE acknowledgement.serial_number = ${input.serialNumber}
        AND acknowledgement.acknowledged_by = ${context.principal.id}
        AND acknowledgement.acknowledged_at <= ${context.now}
        AND NOT EXISTS (SELECT 1 FROM acknowledgement inserted)
      LIMIT 1
    `);
    return result.rows.length > 0;
  }

  async reportOwnHandoffDiscrepancy(context: ExecutionContext, input: ReportOwnWorkplaceDeviceHandoffDiscrepancyInput) {
    const result = await this.transaction.execute(sql`
      INSERT INTO access.workplace_device_handoff_disputes
        (organization_id, asset_reference, discrepancy_kind, reported_serial_number, reported_at, reported_by)
      SELECT device.organization_id, device.asset_reference, ${input.kind}, ${input.reportedSerialNumber ?? null},
        ${context.now}, ${context.principal.id}
      FROM access.workplace_devices device
      JOIN access.workplace_device_handoff_reports handoff USING (organization_id, asset_reference)
      WHERE device.organization_id = ${context.organizationId}::uuid
        AND device.asset_reference = ${input.assetReference}
        AND device.assigned_principal_id = ${context.principal.id}
        AND device.registered_at <= ${context.now} AND handoff.reported_at <= ${context.now}
        AND (${input.kind} <> 'serial_mismatch' OR handoff.serial_number <> ${input.reportedSerialNumber ?? ''})
        AND NOT EXISTS (SELECT 1 FROM access.workplace_device_handoff_acknowledgements acknowledgement
          WHERE acknowledgement.organization_id = device.organization_id AND acknowledgement.asset_reference = device.asset_reference
            AND acknowledgement.acknowledged_at <= ${context.now})
      ON CONFLICT (organization_id, asset_reference) DO NOTHING
      RETURNING asset_reference
    `);
    return result.rows.length > 0;
  }

  async register(context: ExecutionContext, input: RegisterWorkplaceDeviceInput) {
    const result = await this.transaction.execute(sql`
      INSERT INTO access.workplace_devices (organization_id, asset_reference, assigned_principal_id, registered_at, registered_by, support_owner_principal_id)
      VALUES (${context.organizationId}::uuid, ${input.assetReference}, ${input.assignedPrincipalId}, ${context.now}, ${context.principal.id}, ${input.supportOwnerPrincipalId ?? null})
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

  async recordOwnReturnHandoff(context: ExecutionContext, assetReference: string) {
    const result = await this.transaction.execute(sql`
      INSERT INTO access.workplace_device_return_handoffs (organization_id, asset_reference, handed_off_at)
      SELECT device.organization_id, device.asset_reference, ${context.now}
      FROM access.workplace_devices device
      JOIN access.worker_access_separations separation
        ON separation.organization_id = device.organization_id AND separation.worker_principal_id = device.assigned_principal_id
      WHERE device.organization_id = ${context.organizationId}::uuid AND device.asset_reference = ${assetReference}
        AND device.assigned_principal_id = ${context.principal.id} AND device.registered_at <= ${context.now}
        AND separation.effective_at <= ${context.now} AND separation.recorded_at <= ${context.now}
        AND NOT EXISTS (SELECT 1 FROM access.workplace_device_returns returned
          WHERE returned.organization_id = device.organization_id AND returned.asset_reference = device.asset_reference)
      ON CONFLICT (organization_id, asset_reference) DO NOTHING
      RETURNING asset_reference
    `);
    return result.rows.length > 0 || !!await this.findOwnReturnStatus(context, assetReference);
  }

  async findOwnReturnStatus(context: ExecutionContext, assetReference: string): Promise<WorkplaceDeviceReturnStatus | undefined> {
    const result = await this.transaction.execute<{ handedOffAt: Date | string; receivedAt: Date | string | null }>(sql`
      SELECT handoff.handed_off_at AS "handedOffAt", returned.received_at AS "receivedAt"
      FROM access.workplace_devices device
      JOIN access.workplace_device_return_handoffs handoff USING (organization_id, asset_reference)
      LEFT JOIN access.workplace_device_returns returned USING (organization_id, asset_reference)
      WHERE device.organization_id = ${context.organizationId}::uuid AND device.asset_reference = ${assetReference}
        AND device.assigned_principal_id = ${context.principal.id} AND handoff.handed_off_at <= ${context.now}
    `);
    const row = result.rows[0];
    if (!row) return undefined;
    const handedOffAt = new Date(row.handedOffAt);
    const receivedAt = row.receivedAt && new Date(row.receivedAt);
    return receivedAt && receivedAt <= context.now
      ? { assetReference, handedOffAt, status: 'received', receivedAt }
      : { assetReference, handedOffAt, status: 'awaiting_receipt' };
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
      principalId: string; supportOwnerPrincipalId: string | null; location: string | null; disposition: ReceiveWorkplaceDeviceInput['disposition'] | null; receivedAt: Date | string | null;
      custodyConfirmedAt: Date | string | null;
      handoffReference: string | null; serialNumber: string | null; reportedAt: Date | string | null; reportedBy: string | null;
      acknowledgedAt: Date | string | null; acknowledgedBy: string | null;
      discrepancyKind: 'not_received' | 'serial_mismatch' | null; discrepancyReportedAt: Date | string | null;
      discrepancyReportedBy: string | null; discrepancyReportedSerialNumber: string | null;
    }>(sql`
      SELECT device.assigned_principal_id AS "principalId", device.support_owner_principal_id AS "supportOwnerPrincipalId",
        returned.custody_location AS location, returned.disposition,
        returned.received_at AS "receivedAt", receipt.confirmed_at AS "custodyConfirmedAt",
        handoff.handoff_reference AS "handoffReference", handoff.serial_number AS "serialNumber",
        handoff.reported_at AS "reportedAt", handoff.reported_by AS "reportedBy",
        acknowledgement.acknowledged_at AS "acknowledgedAt", acknowledgement.acknowledged_by AS "acknowledgedBy",
        dispute.discrepancy_kind AS "discrepancyKind", dispute.reported_at AS "discrepancyReportedAt",
        dispute.reported_by AS "discrepancyReportedBy", dispute.reported_serial_number AS "discrepancyReportedSerialNumber"
      FROM access.workplace_devices device
      LEFT JOIN access.workplace_device_returns returned
        ON returned.organization_id = device.organization_id AND returned.asset_reference = device.asset_reference
        AND returned.received_at <= ${context.now}
      LEFT JOIN access.workplace_device_receipts receipt
        ON receipt.organization_id = device.organization_id AND receipt.asset_reference = device.asset_reference
        AND receipt.confirmed_at <= ${context.now}
      LEFT JOIN access.workplace_device_handoff_reports handoff
        ON handoff.organization_id = device.organization_id AND handoff.asset_reference = device.asset_reference
        AND handoff.reported_at <= ${context.now}
      LEFT JOIN access.workplace_device_handoff_acknowledgements acknowledgement
        ON acknowledgement.organization_id = device.organization_id AND acknowledgement.asset_reference = device.asset_reference
        AND acknowledgement.acknowledged_at <= ${context.now}
      LEFT JOIN access.workplace_device_handoff_disputes dispute
        ON dispute.organization_id = device.organization_id AND dispute.asset_reference = device.asset_reference
        AND dispute.reported_at <= ${context.now}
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
      ...(row.custodyConfirmedAt ? { custodyConfirmedAt: new Date(row.custodyConfirmedAt) } : {}),
      ...(row.supportOwnerPrincipalId ? { supportOwnerPrincipalId: row.supportOwnerPrincipalId } : {}),
      ...(row.handoffReference && row.serialNumber && row.reportedAt && row.reportedBy ? {
        handoff: {
          handoffReference: row.handoffReference,
          serialNumber: row.serialNumber,
          reportedAt: new Date(row.reportedAt),
          reportedBy: row.reportedBy,
          status: row.discrepancyReportedAt ? 'disputed' : row.acknowledgedAt ? 'acknowledged' : 'awaiting_acknowledgement',
          ...(row.acknowledgedAt ? { acknowledgedAt: new Date(row.acknowledgedAt) } : {}),
          ...(row.acknowledgedBy ? { acknowledgedBy: row.acknowledgedBy } : {}),
          ...(row.discrepancyKind && row.discrepancyReportedAt && row.discrepancyReportedBy ? {
            discrepancy: {
              kind: row.discrepancyKind,
              reportedAt: new Date(row.discrepancyReportedAt),
              reportedBy: row.discrepancyReportedBy,
              ...(row.discrepancyReportedSerialNumber ? { reportedSerialNumber: row.discrepancyReportedSerialNumber } : {}),
            },
          } : {}),
        },
      } : {}) };
  }

  async findOwnInventory(context: ExecutionContext, assetReference: string) {
    const assigned = await this.transaction.execute(sql`
      SELECT 1 FROM access.workplace_devices
      WHERE organization_id = ${context.organizationId}::uuid AND asset_reference = ${assetReference}
        AND assigned_principal_id = ${context.principal.id} AND registered_at <= ${context.now}
    `);
    return assigned.rows.length ? this.findInventory(context, assetReference) : undefined;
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
        response_entitlements = ARRAY(SELECT jsonb_array_elements_text(${JSON.stringify(input.responseEntitlements)}::jsonb)),
        exposed_information_categories = CASE WHEN ${input.exposedInformationCategories !== undefined}
          THEN ARRAY(SELECT jsonb_array_elements_text(${JSON.stringify(input.exposedInformationCategories ?? [])}::jsonb)) END
      WHERE organization_id = ${context.organizationId}::uuid AND id = ${input.incidentId}::uuid
      RETURNING id
    `);
    return result.rows.length > 0;
  }

  async findOwn(context: ExecutionContext, id: string) {
    const result = await this.transaction.execute<Omit<WorkplaceDeviceIncidentStatus, 'supportOwnerPrincipalId'> & { supportOwnerPrincipalId: string | null }>(sql`
      SELECT incident.id AS "incidentId", incident.asset_reference AS "assetReference",
        CASE WHEN incident.assessed_at <= ${context.now} THEN 'assessed' ELSE 'reported' END AS status,
        device.support_owner_principal_id AS "supportOwnerPrincipalId"
      FROM access.workplace_device_incidents incident
      JOIN access.workplace_devices device USING (organization_id, asset_reference)
      WHERE incident.organization_id = ${context.organizationId}::uuid AND incident.id = ${id}::uuid
        AND incident.reporting_principal_id = ${context.principal.id} AND incident.reported_at <= ${context.now}
    `);
    const row = result.rows[0];
    if (!row) return undefined;
    const { supportOwnerPrincipalId, ...status } = row;
    return supportOwnerPrincipalId ? { ...status, supportOwnerPrincipalId } : status;
  }

  async findForResponse(context: ExecutionContext, id: string) {
    const result = await this.transaction.execute<Omit<WorkplaceDeviceIncident, 'exposedInformationCategories'> & { exposedInformationCategories: string[] | null }>(sql`
      SELECT id AS "incidentId", asset_reference AS "assetReference",
        CASE WHEN assessed_at <= ${context.now} THEN 'assessed' ELSE 'reported' END AS status,
        CASE WHEN assessed_at <= ${context.now} THEN response_entitlements END AS "responseEntitlements",
        CASE WHEN assessed_at <= ${context.now} THEN exposed_information_categories END AS "exposedInformationCategories"
      FROM access.workplace_device_incidents
      WHERE organization_id = ${context.organizationId}::uuid AND id = ${id}::uuid AND reported_at <= ${context.now}
    `);
    const row = result.rows[0];
    if (!row) return undefined;
    const { exposedInformationCategories, ...incident } = row;
    return exposedInformationCategories ? { ...incident, exposedInformationCategories } : incident;
  }
}
