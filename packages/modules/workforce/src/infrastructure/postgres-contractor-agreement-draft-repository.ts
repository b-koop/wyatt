import { sql } from 'drizzle-orm';
import type { DatabaseTransaction } from '@wyatt/db';
import type { ExecutionContext } from '@wyatt/kernel';
import type { ContractorAgreementDraftRepository, RecordContractorAgreementDraftInput } from '../application/contractor-agreement-draft.ts';

export class PostgresContractorAgreementDraftRepository implements ContractorAgreementDraftRepository {
  constructor(private readonly transaction: DatabaseTransaction) {}

  async record(context: ExecutionContext, input: RecordContractorAgreementDraftInput) {
    const { amountMinor, currency, paymentBasis } = input.compensation;
    const result = await this.transaction.execute<{ id: string }>(sql`
      INSERT INTO workforce.contractor_agreement_drafts
        (organization_id, contractor_profile_id, engaging_party, contractor_party, scope, amount_minor, currency, payment_basis,
          recorded_at, recorded_by)
      SELECT organization_id, id, ${input.engagingParty}, ${input.contractorParty}, ${input.scope}, ${amountMinor}::bigint,
        ${currency}, ${paymentBasis}, ${context.now}, ${context.principal.id}
      FROM workforce.contractor_profiles
      WHERE organization_id = ${context.organizationId}::uuid AND id = ${input.contractorProfileId}::uuid
      RETURNING id
    `);
    return result.rows[0]?.id;
  }

  async find(context: ExecutionContext, draftId: string) {
    const result = await this.transaction.execute<Omit<RecordContractorAgreementDraftInput, 'compensation'> & {
      amountMinor: string;
      currency: string;
      paymentBasis: string;
    }>(sql`
      SELECT contractor_profile_id AS "contractorProfileId", engaging_party AS "engagingParty",
        contractor_party AS "contractorParty", scope, amount_minor::text AS "amountMinor", currency, payment_basis AS "paymentBasis"
      FROM workforce.contractor_agreement_drafts
      WHERE organization_id = ${context.organizationId}::uuid AND id = ${draftId}::uuid
        AND recorded_at <= ${context.now}
    `);
    const row = result.rows[0];
    if (!row) return undefined;
    const { amountMinor, currency, paymentBasis, ...draft } = row;
    return { ...draft, compensation: { amountMinor: Number(amountMinor), currency, paymentBasis } };
  }
}
