import { sql } from 'drizzle-orm';
import type { DatabaseTransaction } from '@wyatt/db';
import type { ExecutionContext } from '@wyatt/kernel';
import type { EmployeeAgreementDraftRepository, RecordEmployeeAgreementDraftInput } from '../application/employee-agreement-draft.ts';
import { PostgresEmployeeAgreementProgressRepository } from './postgres-employee-agreement-progress-repository.ts';

export class PostgresEmployeeAgreementDraftRepository implements EmployeeAgreementDraftRepository {
  constructor(private readonly transaction: DatabaseTransaction) {}

  async record(context: ExecutionContext, input: RecordEmployeeAgreementDraftInput) {
    const progress = await new PostgresEmployeeAgreementProgressRepository(this.transaction)
      .create(context, { employeeProfileId: input.employeeProfileId, reviewStatus: 'preparing' });
    if (!progress) return undefined;
    await this.transaction.execute(sql`
      INSERT INTO workforce.employee_agreement_drafts
        (organization_id, agreement_id, proposed_role, work_location, proposed_terms, recorded_at, recorded_by)
      VALUES (${context.organizationId}::uuid, ${progress.agreementId}::uuid, ${input.proposedRole},
        ${input.workLocation}, ${input.proposedTerms}, ${context.now}, ${context.principal.id})
    `);
    return progress.agreementId;
  }

  async find(context: ExecutionContext, agreementId: string) {
    const result = await this.transaction.execute<RecordEmployeeAgreementDraftInput>(sql`
      SELECT progress.employee_profile_id AS "employeeProfileId", draft.proposed_role AS "proposedRole",
        draft.work_location AS "workLocation", draft.proposed_terms AS "proposedTerms"
      FROM workforce.employee_agreement_drafts draft
      JOIN workforce.employee_agreement_progress progress
        ON progress.organization_id = draft.organization_id AND progress.id = draft.agreement_id
      WHERE draft.organization_id = ${context.organizationId}::uuid AND draft.agreement_id = ${agreementId}::uuid
        AND draft.recorded_at <= ${context.now}
    `);
    return result.rows[0];
  }
}
