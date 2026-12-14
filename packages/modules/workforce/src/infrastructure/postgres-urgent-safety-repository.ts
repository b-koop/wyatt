import { sql } from 'drizzle-orm';
import type { DatabaseTransaction } from '@wyatt/db';
import type { ExecutionContext } from '@wyatt/kernel';
import type { EscalateEmployeeConcernRiskInput, EscalateUrgentSafetyConcernInput, UrgentSafetyAlert, UrgentSafetyRepository } from '../application/urgent-safety-escalation.ts';

export class PostgresUrgentSafetyRepository implements UrgentSafetyRepository {
  constructor(private readonly transaction: DatabaseTransaction) {}

  async designate(context: ExecutionContext, responderPrincipalId: string) {
    const result = await this.transaction.execute(sql`
      INSERT INTO workforce.urgent_safety_channels (organization_id, responder_principal_id, designated_at)
      VALUES (${context.organizationId}::uuid, ${responderPrincipalId}, ${context.now})
      ON CONFLICT (organization_id) DO UPDATE
        SET responder_principal_id = excluded.responder_principal_id, designated_at = excluded.designated_at
      WHERE workforce.urgent_safety_channels.designated_at <= excluded.designated_at
      RETURNING organization_id
    `);
    return result.rows.length > 0;
  }

  async escalate(context: ExecutionContext, input: EscalateUrgentSafetyConcernInput) {
    const result = await this.transaction.execute<{ id: string }>(sql`
      INSERT INTO workforce.urgent_safety_alerts (organization_id, location, immediate_risk, received_at)
      SELECT organization_id, ${input.location}, ${input.immediateRisk}, ${context.now}
      FROM workforce.urgent_safety_channels
      WHERE organization_id = ${context.organizationId}::uuid AND designated_at <= ${context.now}
      RETURNING id
    `);
    return result.rows[0]?.id;
  }

  async escalateCase(context: ExecutionContext, input: EscalateEmployeeConcernRiskInput) {
    const result = await this.transaction.execute<{ id: string }>(sql`
      INSERT INTO workforce.urgent_safety_alerts (organization_id, location, immediate_risk, received_at, concern_id, escalated_by)
      SELECT concern.organization_id, ${input.location}, ${input.immediateRisk}, ${context.now}, concern.id, ${context.principal.id}
      FROM workforce.employee_manager_concerns concern
      JOIN workforce.urgent_safety_channels channel ON channel.organization_id = concern.organization_id
      WHERE concern.organization_id = ${context.organizationId}::uuid AND concern.id = ${input.concernId}::uuid
        AND concern.contact_principal_id = ${context.principal.id} AND concern.received_at <= ${context.now}
        AND NOT concern.handling_suspended AND channel.designated_at <= ${context.now}
      FOR UPDATE OF concern
      RETURNING id
    `);
    return result.rows[0]?.id;
  }

  async list(context: ExecutionContext) {
    const result = await this.transaction.execute<Omit<UrgentSafetyAlert, 'receivedAt'> & { receivedAt: string | Date }>(sql`
      SELECT alert.id AS "alertId", alert.location, alert.immediate_risk AS "immediateRisk", alert.received_at AS "receivedAt"
      FROM workforce.urgent_safety_alerts alert
      JOIN workforce.urgent_safety_channels channel ON channel.organization_id = alert.organization_id
      WHERE alert.organization_id = ${context.organizationId}::uuid AND channel.responder_principal_id = ${context.principal.id}
        AND channel.designated_at <= ${context.now} AND alert.received_at <= ${context.now}
      ORDER BY alert.received_at DESC, alert.id
    `);
    return result.rows.map(row => ({ ...row, receivedAt: new Date(row.receivedAt) }));
  }
}
