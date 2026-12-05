import { sql } from 'drizzle-orm';
import type { DatabaseTransaction } from '@wyatt/db';
import type { ExecutionContext } from '@wyatt/kernel';
import type { EmployeeGrievanceForAssessment, EmployeeGrievanceOutcome, EmployeeGrievanceRepository, RecordEmployeeGrievanceOutcomeInput, SubmitEmployeeGrievanceInput } from '../application/employee-grievance.ts';

export class PostgresEmployeeGrievanceRepository implements EmployeeGrievanceRepository {
  constructor(private readonly transaction: DatabaseTransaction) {}

  async submit(context: ExecutionContext, input: SubmitEmployeeGrievanceInput) {
    const result = await this.transaction.execute<{ id: string }>(sql`
      INSERT INTO workforce.employee_grievances
        (organization_id, employee_profile_id, reporter_principal_id, contact_principal_id, description, initial_evidence, received_at)
      SELECT link.organization_id, link.employee_profile_id, link.employee_principal_id, contact.principal_id,
        ${input.description}, ${input.evidence ?? null}, ${context.now}
      FROM workforce.employee_profile_account_links link
      JOIN workforce.employee_concern_contacts contact ON contact.organization_id = link.organization_id
      WHERE link.organization_id = ${context.organizationId}::uuid
        AND link.employee_principal_id = ${context.principal.id} AND link.linked_at <= ${context.now}
        AND contact.principal_id = ${input.contactPrincipalId} AND contact.designated_at <= ${context.now}
      RETURNING id
    `);
    return result.rows[0]?.id;
  }

  async findForAssessment(context: ExecutionContext, id: string, canReadSanction: boolean) {
    const result = await this.transaction.execute<Omit<EmployeeGrievanceForAssessment, 'privateSanction'> & { privateSanction: string | null }>(sql`
      SELECT grievance.description, grievance.initial_evidence AS evidence,
        CASE WHEN outcome.published_at <= ${context.now} THEN 'outcome_published'
          WHEN outcome.grievance_id IS NOT NULL THEN 'outcome_recorded' ELSE 'awaiting_assessment' END AS status,
        CASE WHEN ${canReadSanction} THEN outcome.private_sanction END AS "privateSanction"
      FROM workforce.employee_grievances grievance
      LEFT JOIN workforce.employee_grievance_outcomes outcome
        ON outcome.organization_id = grievance.organization_id AND outcome.grievance_id = grievance.id
        AND outcome.decided_at <= ${context.now}
      WHERE grievance.organization_id = ${context.organizationId}::uuid AND grievance.id = ${id}::uuid
        AND grievance.contact_principal_id = ${context.principal.id} AND grievance.received_at <= ${context.now}
    `);
    const row = result.rows[0];
    if (!row) return undefined;
    const { privateSanction, ...assessment } = row;
    return { ...assessment, ...(privateSanction ? { privateSanction } : {}) };
  }

  async recordOutcome(context: ExecutionContext, input: RecordEmployeeGrievanceOutcomeInput) {
    const result = await this.transaction.execute(sql`
      INSERT INTO workforce.employee_grievance_outcomes
        (organization_id, grievance_id, decision, appeal_route, private_sanction, decided_by, decided_at)
      SELECT organization_id, id, ${input.decision}, ${input.appealRoute ?? null}, ${input.privateSanction ?? null},
        ${context.principal.id}, ${context.now}
      FROM workforce.employee_grievances
      WHERE organization_id = ${context.organizationId}::uuid AND id = ${input.grievanceId}::uuid
        AND contact_principal_id = ${context.principal.id} AND received_at <= ${context.now}
      ON CONFLICT (organization_id, grievance_id) DO NOTHING
      RETURNING grievance_id
    `);
    return result.rows.length > 0;
  }

  async publishOutcome(context: ExecutionContext, id: string) {
    const result = await this.transaction.execute(sql`
      UPDATE workforce.employee_grievance_outcomes outcome
      SET published_at = coalesce(outcome.published_at, ${context.now})
      FROM workforce.employee_grievances grievance
      WHERE grievance.organization_id = outcome.organization_id AND grievance.id = outcome.grievance_id
        AND outcome.organization_id = ${context.organizationId}::uuid AND outcome.grievance_id = ${id}::uuid
        AND grievance.contact_principal_id = ${context.principal.id} AND outcome.decided_at <= ${context.now}
        AND (outcome.published_at IS NULL OR outcome.published_at <= ${context.now})
      RETURNING outcome.grievance_id
    `);
    return result.rows.length > 0;
  }

  async findOwnOutcome(context: ExecutionContext, id: string) {
    const result = await this.transaction.execute<Omit<EmployeeGrievanceOutcome, 'publishedAt'> & { publishedAt: Date | string }>(sql`
      SELECT outcome.decision, outcome.appeal_route AS "appealRoute", outcome.published_at AS "publishedAt"
      FROM workforce.employee_grievance_outcomes outcome
      JOIN workforce.employee_grievances grievance
        ON grievance.organization_id = outcome.organization_id AND grievance.id = outcome.grievance_id
      WHERE outcome.organization_id = ${context.organizationId}::uuid AND outcome.grievance_id = ${id}::uuid
        AND grievance.reporter_principal_id = ${context.principal.id} AND outcome.published_at <= ${context.now}
    `);
    const row = result.rows[0];
    return row && { ...row, publishedAt: new Date(row.publishedAt) };
  }
}
