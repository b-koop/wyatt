import { sql } from 'drizzle-orm';
import type { DatabaseTransaction } from '@wyatt/db';
import type { ExecutionContext } from '@wyatt/kernel';
import type { EmployeeGrievanceRepository, SubmitEmployeeGrievanceInput } from '../application/employee-grievance.ts';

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

  async findForAssessment(context: ExecutionContext, id: string) {
    const result = await this.transaction.execute<{ description: string; evidence: string | null }>(sql`
      SELECT description, initial_evidence AS evidence
      FROM workforce.employee_grievances
      WHERE organization_id = ${context.organizationId}::uuid AND id = ${id}::uuid
        AND contact_principal_id = ${context.principal.id} AND received_at <= ${context.now}
    `);
    return result.rows[0];
  }
}
