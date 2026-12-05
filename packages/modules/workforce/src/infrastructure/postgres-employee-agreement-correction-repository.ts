import { sql } from 'drizzle-orm';
import type { DatabaseTransaction } from '@wyatt/db';
import type { ExecutionContext } from '@wyatt/kernel';
import type { EmployeeAgreementCorrectionRepository, ProposeEmployeeAgreementCorrectionInput } from '../application/employee-agreement-correction.ts';

export class PostgresEmployeeAgreementCorrectionRepository implements EmployeeAgreementCorrectionRepository {
  constructor(private readonly transaction: DatabaseTransaction) {}

  async propose(context: ExecutionContext, input: ProposeEmployeeAgreementCorrectionInput) {
    const result = await this.transaction.execute<{ id: string }>(sql`
      INSERT INTO workforce.employee_agreement_corrections
        (organization_id, agreement_id, affected_terms, proposed_at, proposed_by)
      SELECT organization_id, id, ${JSON.stringify(input.affectedTerms)}::jsonb, ${context.now}, ${context.principal.id}
      FROM workforce.employee_agreement_progress
      WHERE organization_id = ${context.organizationId}::uuid AND id = ${input.agreementId}::uuid
        AND recorded_at <= ${context.now}
      RETURNING id
    `);
    return result.rows[0]?.id;
  }

  async find(context: ExecutionContext, correctionId: string) {
    const result = await this.transaction.execute<ProposeEmployeeAgreementCorrectionInput & { correctionId: string }>(sql`
      SELECT id AS "correctionId", agreement_id AS "agreementId", affected_terms AS "affectedTerms"
      FROM workforce.employee_agreement_corrections
      WHERE organization_id = ${context.organizationId}::uuid AND id = ${correctionId}::uuid
        AND proposed_at <= ${context.now}
    `);
    return result.rows[0];
  }
}
