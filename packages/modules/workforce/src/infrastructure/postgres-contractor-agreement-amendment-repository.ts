import { sql, type SQL } from 'drizzle-orm';
import type { DatabaseTransaction } from '@wyatt/db';
import type { ExecutionContext } from '@wyatt/kernel';
import type {
  ContractorAgreementAmendmentRepository, ProposeContractorAgreementAmendmentInput,
} from '../application/contractor-agreement-amendment.ts';

type TermsRow = { scope: string; amountMinor: string; currency: string; paymentBasis: string };

const termColumns = sql`draft.scope, draft.amount_minor::text AS "amountMinor", draft.currency, draft.payment_basis AS "paymentBasis"`;

function mapTerms({ scope, amountMinor, currency, paymentBasis }: TermsRow) {
  return { scope, compensation: { amountMinor: Number(amountMinor), currency, paymentBasis } };
}

export class PostgresContractorAgreementAmendmentRepository implements ContractorAgreementAmendmentRepository {
  constructor(private readonly transaction: DatabaseTransaction) {}

  async findPublishedTerms(context: ExecutionContext, draftId: string) {
    const result = await this.transaction.execute<TermsRow>(sql`
      SELECT ${termColumns}
      FROM workforce.contractor_agreement_publications publication
      JOIN workforce.contractor_agreement_drafts draft
        ON draft.organization_id = publication.organization_id AND draft.id = publication.draft_id
      WHERE publication.organization_id = ${context.organizationId}::uuid AND publication.draft_id = ${draftId}::uuid
        AND publication.published_at <= ${context.now}
    `);
    const row = result.rows[0];
    return row && mapTerms(row);
  }

  async propose(context: ExecutionContext, input: ProposeContractorAgreementAmendmentInput) {
    const result = await this.transaction.execute<{ id: string }>(sql`
      INSERT INTO workforce.contractor_agreement_amendments
        (organization_id, draft_id, proposed_scope, proposed_amount_minor, proposed_currency, proposed_payment_basis,
          proposed_at, proposed_by)
      VALUES (${context.organizationId}::uuid, ${input.draftId}::uuid, ${input.scope ?? null},
        ${input.compensation?.amountMinor ?? null}::bigint, ${input.compensation?.currency ?? null},
        ${input.compensation?.paymentBasis ?? null}, ${context.now}, ${context.principal.id})
      RETURNING id
    `);
    return result.rows[0].id;
  }

  async publish(context: ExecutionContext, amendmentId: string) {
    const result = await this.transaction.execute(sql`
      WITH eligible AS (
        SELECT amendment.organization_id, amendment.id
        FROM workforce.contractor_agreement_amendments amendment
        JOIN workforce.contractor_agreement_drafts draft
          ON draft.organization_id = amendment.organization_id AND draft.id = amendment.draft_id
        JOIN workforce.contractor_profile_account_links link
          ON link.organization_id = draft.organization_id AND link.contractor_profile_id = draft.contractor_profile_id
        WHERE amendment.organization_id = ${context.organizationId}::uuid AND amendment.id = ${amendmentId}::uuid
          AND amendment.proposed_at <= ${context.now} AND link.linked_at <= ${context.now}
      ), published AS (
        INSERT INTO workforce.contractor_amendment_publications (organization_id, amendment_id, published_at, published_by)
        SELECT organization_id, id, ${context.now}, ${context.principal.id} FROM eligible
        ON CONFLICT (organization_id, amendment_id) DO NOTHING
        RETURNING amendment_id
      )
      SELECT id FROM eligible
    `);
    return result.rows.length > 0;
  }

  async find(context: ExecutionContext, amendmentId: string) {
    const records = await this.readAmendments(context, sql`amendment.id = ${amendmentId}::uuid`);
    return records[0];
  }

  async findPublishedForContractor(context: ExecutionContext, amendmentIds: readonly string[]) {
    return this.readAmendments(context, sql`
      amendment.id = ANY(ARRAY[${sql.join(amendmentIds.map(id => sql`${id}::uuid`), sql`, `)}]::uuid[])
      AND EXISTS (
        SELECT 1 FROM workforce.contractor_amendment_publications publication
        JOIN workforce.contractor_profile_account_links link
          ON link.organization_id = draft.organization_id AND link.contractor_profile_id = draft.contractor_profile_id
        WHERE publication.organization_id = amendment.organization_id
          AND publication.amendment_id = amendment.id AND publication.published_at <= ${context.now}
          AND link.contractor_principal_id = ${context.principal.id} AND link.linked_at <= ${context.now}
      )
    `);
  }

  private async readAmendments(context: ExecutionContext, visibility: SQL) {
    const result = await this.transaction.execute<TermsRow & {
      amendmentId: string; draftId: string; proposedScope: string | null;
      proposedAmountMinor: string | null; proposedCurrency: string | null; proposedPaymentBasis: string | null;
    }>(sql`
      SELECT amendment.id AS "amendmentId", amendment.draft_id AS "draftId", ${termColumns},
        amendment.proposed_scope AS "proposedScope", amendment.proposed_amount_minor::text AS "proposedAmountMinor",
        amendment.proposed_currency AS "proposedCurrency", amendment.proposed_payment_basis AS "proposedPaymentBasis"
      FROM workforce.contractor_agreement_amendments amendment
      JOIN workforce.contractor_agreement_drafts draft
        ON draft.organization_id = amendment.organization_id AND draft.id = amendment.draft_id
      WHERE amendment.organization_id = ${context.organizationId}::uuid AND amendment.proposed_at <= ${context.now}
        AND ${visibility}
    `);
    return result.rows.map(row => {
      const { amendmentId: id, draftId, proposedScope, proposedAmountMinor, proposedCurrency, proposedPaymentBasis } = row;
      return {
        amendmentId: id, draftId, existingTerms: mapTerms(row),
        proposedChanges: {
          ...(proposedScope === null ? {} : { scope: proposedScope }),
          ...(proposedAmountMinor !== null && proposedCurrency !== null && proposedPaymentBasis !== null
            ? { compensation: { amountMinor: Number(proposedAmountMinor), currency: proposedCurrency, paymentBasis: proposedPaymentBasis } }
            : {}),
        },
      };
    });
  }
}
