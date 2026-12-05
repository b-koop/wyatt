import { sql, type SQL } from 'drizzle-orm';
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

  async publish(context: ExecutionContext, draftId: string) {
    const result = await this.transaction.execute<{ draftId: string }>(sql`
      WITH eligible AS (
        SELECT draft.organization_id, draft.id
        FROM workforce.contractor_agreement_drafts draft
        JOIN workforce.contractor_profile_account_links link
          USING (organization_id, contractor_profile_id)
        WHERE draft.organization_id = ${context.organizationId}::uuid AND draft.id = ${draftId}::uuid
          AND draft.recorded_at <= ${context.now} AND link.linked_at <= ${context.now}
      ), published AS (
        INSERT INTO workforce.contractor_agreement_publications (organization_id, draft_id, published_at, published_by)
        SELECT organization_id, id, ${context.now}, ${context.principal.id} FROM eligible
        ON CONFLICT (organization_id, draft_id) DO NOTHING
        RETURNING draft_id
      )
      SELECT id AS "draftId" FROM eligible
    `);
    return result.rows.length > 0;
  }

  async find(context: ExecutionContext, draftId: string) {
    return this.readDraft(context, draftId, sql``);
  }

  async canReadPublishedStatus(context: ExecutionContext, draftId: string, canReadAsAdministrator: boolean) {
    const result = await this.transaction.execute(sql`
      SELECT draft.id
      FROM workforce.contractor_agreement_drafts draft
      JOIN workforce.contractor_agreement_publications publication
        ON publication.organization_id = draft.organization_id AND publication.draft_id = draft.id
      WHERE draft.organization_id = ${context.organizationId}::uuid AND draft.id = ${draftId}::uuid
        AND publication.published_at <= ${context.now}
        AND (${canReadAsAdministrator} OR EXISTS (
          SELECT 1 FROM workforce.contractor_profile_account_links link
          WHERE link.organization_id = draft.organization_id AND link.contractor_profile_id = draft.contractor_profile_id
            AND link.contractor_principal_id = ${context.principal.id} AND link.linked_at <= ${context.now}
        ))
    `);
    return result.rows.length > 0;
  }

  async findPublishedForContractor(context: ExecutionContext, draftId: string) {
    return this.readDraft(context, draftId, sql`
      AND EXISTS (
        SELECT 1 FROM workforce.contractor_agreement_publications publication
        JOIN workforce.contractor_profile_account_links link
          ON link.organization_id = draft.organization_id AND link.contractor_profile_id = draft.contractor_profile_id
        WHERE publication.organization_id = draft.organization_id AND publication.draft_id = draft.id
          AND publication.published_at <= ${context.now}
          AND link.contractor_principal_id = ${context.principal.id} AND link.linked_at <= ${context.now}
      )
    `);
  }

  private async readDraft(context: ExecutionContext, draftId: string, visibility: SQL) {
    const result = await this.transaction.execute<Omit<RecordContractorAgreementDraftInput, 'compensation'> & {
      amountMinor: string;
      currency: string;
      paymentBasis: string;
    }>(sql`
      SELECT contractor_profile_id AS "contractorProfileId", engaging_party AS "engagingParty",
        contractor_party AS "contractorParty", scope, amount_minor::text AS "amountMinor", currency, payment_basis AS "paymentBasis"
      FROM workforce.contractor_agreement_drafts draft
      WHERE organization_id = ${context.organizationId}::uuid AND id = ${draftId}::uuid
        AND recorded_at <= ${context.now}
        ${visibility}
    `);
    const row = result.rows[0];
    if (!row) return undefined;
    const { amountMinor, currency, paymentBasis, ...draft } = row;
    return { ...draft, compensation: { amountMinor: Number(amountMinor), currency, paymentBasis } };
  }
}
