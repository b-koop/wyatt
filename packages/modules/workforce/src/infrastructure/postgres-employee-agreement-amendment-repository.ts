import { sql } from 'drizzle-orm';
import type { DatabaseTransaction } from '@wyatt/db';
import type { ExecutionContext } from '@wyatt/kernel';
import type {
  EmployeeAgreementAmendmentRepository, OwnEmployeeAgreementAmendment, ProposeEmployeeAgreementAmendmentInput,
} from '../application/employee-agreement-amendment.ts';

const employeeAccount = sql`
  JOIN workforce.employee_agreement_responses response
    ON response.organization_id = amendment.organization_id AND response.agreement_id = amendment.agreement_id
  JOIN workforce.employee_agreement_progress progress
    ON progress.organization_id = amendment.organization_id AND progress.id = amendment.agreement_id
  JOIN workforce.employee_profile_account_links link
    ON link.organization_id = progress.organization_id AND link.employee_profile_id = progress.employee_profile_id
    AND link.employee_principal_id = response.signer_principal_id
`;

export class PostgresEmployeeAgreementAmendmentRepository implements EmployeeAgreementAmendmentRepository {
  constructor(private readonly transaction: DatabaseTransaction) {}

  async propose(context: ExecutionContext, input: ProposeEmployeeAgreementAmendmentInput) {
    const result = await this.transaction.execute<{ id: string }>(sql`
      INSERT INTO workforce.employee_agreement_amendments
        (organization_id, agreement_id, proposed_terms, proposed_at, proposed_by)
      SELECT response.organization_id, response.agreement_id, ${input.proposedTerms}, ${context.now}, ${context.principal.id}
      FROM workforce.employee_agreement_responses response
      JOIN workforce.employee_agreement_drafts draft
        ON draft.organization_id = response.organization_id AND draft.agreement_id = response.agreement_id
      WHERE response.organization_id = ${context.organizationId}::uuid AND response.agreement_id = ${input.agreementId}::uuid
        AND response.signature_name IS NOT NULL AND response.responded_at <= ${context.now}
        AND draft.proposed_terms <> ${input.proposedTerms}
      RETURNING id
    `);
    return result.rows[0]?.id;
  }

  async publish(context: ExecutionContext, amendmentId: string) {
    const result = await this.transaction.execute(sql`
      WITH eligible AS (
        SELECT amendment.organization_id, amendment.id
        FROM workforce.employee_agreement_amendments amendment
        ${employeeAccount}
        WHERE amendment.organization_id = ${context.organizationId}::uuid AND amendment.id = ${amendmentId}::uuid
          AND amendment.proposed_at <= ${context.now} AND link.linked_at <= ${context.now}
      ), published AS (
        INSERT INTO workforce.employee_amendment_publications (organization_id, amendment_id, published_at, published_by)
        SELECT organization_id, id, ${context.now}, ${context.principal.id} FROM eligible
        ON CONFLICT (organization_id, amendment_id) DO NOTHING
        RETURNING amendment_id
      )
      SELECT id FROM eligible
    `);
    return result.rows.length > 0;
  }

  async findPublishedForEmployee(context: ExecutionContext, amendmentId: string) {
    const result = await this.transaction.execute<Pick<OwnEmployeeAgreementAmendment,
      'agreementId' | 'amendmentId' | 'existingTerms' | 'proposedTerms'
    >>(sql`
      SELECT amendment.id AS "amendmentId", amendment.agreement_id AS "agreementId",
        draft.proposed_terms AS "existingTerms", amendment.proposed_terms AS "proposedTerms"
      FROM workforce.employee_amendment_publications publication
      JOIN workforce.employee_agreement_amendments amendment
        ON amendment.organization_id = publication.organization_id AND amendment.id = publication.amendment_id
      JOIN workforce.employee_agreement_drafts draft
        ON draft.organization_id = amendment.organization_id AND draft.agreement_id = amendment.agreement_id
      ${employeeAccount}
      WHERE publication.organization_id = ${context.organizationId}::uuid AND publication.amendment_id = ${amendmentId}::uuid
        AND publication.published_at <= ${context.now} AND link.linked_at <= ${context.now}
        AND link.employee_principal_id = ${context.principal.id}
    `);
    return result.rows[0];
  }
}
