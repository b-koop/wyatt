import { sql } from 'drizzle-orm';
import type { DatabaseTransaction } from '@wyatt/db';
import type { ExecutionContext } from '@wyatt/kernel';
import type {
  AgreementTerminationProposalRepository, OwnContractorTerminationNotice, PublishContractorTerminationNoticeInput,
  ProposeAgreementTerminationInput, RecordedAgreementTerminationProposal,
} from '../application/agreement-termination-proposal.ts';

export class PostgresAgreementTerminationProposalRepository implements AgreementTerminationProposalRepository {
  constructor(private readonly transaction: DatabaseTransaction) {}

  async propose(context: ExecutionContext, input: ProposeAgreementTerminationInput) {
    const result = await this.transaction.execute<{ id: string }>(sql`
      INSERT INTO workforce.agreement_termination_proposals
        (organization_id, agreement_term_id, proposed_ends_on, reason, proposed_at, proposed_by)
      SELECT organization_id, id, ${input.proposedEndsOn}::date, ${input.reason}, ${context.now}, ${context.principal.id}
      FROM workforce.agreement_terms
      WHERE organization_id = ${context.organizationId}::uuid AND id = ${input.agreementTermId}::uuid
        AND recorded_at <= ${context.now}
      RETURNING id
    `);
    return result.rows[0]?.id;
  }

  async publishNotice(context: ExecutionContext, input: PublishContractorTerminationNoticeInput) {
    const result = await this.transaction.execute<{ published: boolean }>(sql`
      WITH eligible AS (
        SELECT proposal.organization_id, proposal.id
        FROM workforce.agreement_termination_proposals proposal
        JOIN workforce.agreement_terms term
          ON term.organization_id = proposal.organization_id AND term.id = proposal.agreement_term_id
        JOIN workforce.contractor_profile_account_links link
          ON link.organization_id = term.organization_id AND link.contractor_profile_id = term.contractor_profile_id
        WHERE proposal.organization_id = ${context.organizationId}::uuid AND proposal.id = ${input.proposalId}::uuid
          AND proposal.proposed_at <= ${context.now} AND link.linked_at <= ${context.now}
      ), published AS (
        INSERT INTO workforce.contractor_termination_notices (organization_id, proposal_id, notice_text, published_at, published_by)
        SELECT organization_id, id, ${input.noticeText}, ${context.now}, ${context.principal.id} FROM eligible
        ON CONFLICT (organization_id, proposal_id) DO NOTHING
        RETURNING proposal_id
      )
      SELECT EXISTS (SELECT 1 FROM published) AS published FROM eligible
    `);
    const row = result.rows[0];
    if (!row) return 'not_found';
    return row.published ? 'published' : 'conflict';
  }

  async findPublishedForContractor(context: ExecutionContext, proposalId: string) {
    const result = await this.transaction.execute<Pick<OwnContractorTerminationNotice,
      'proposalId' | 'noticeText' | 'recordedEndsOn' | 'proposedEndsOn'
    >>(sql`
      SELECT proposal.id AS "proposalId", notice.notice_text AS "noticeText", term.ends_on::text AS "recordedEndsOn",
        proposal.proposed_ends_on::text AS "proposedEndsOn"
      FROM workforce.contractor_termination_notices notice
      JOIN workforce.agreement_termination_proposals proposal
        ON proposal.organization_id = notice.organization_id AND proposal.id = notice.proposal_id
      JOIN workforce.agreement_terms term
        ON term.organization_id = proposal.organization_id AND term.id = proposal.agreement_term_id
      JOIN workforce.contractor_profile_account_links link
        ON link.organization_id = term.organization_id AND link.contractor_profile_id = term.contractor_profile_id
      WHERE notice.organization_id = ${context.organizationId}::uuid AND notice.proposal_id = ${proposalId}::uuid
        AND notice.published_at <= ${context.now}
        AND link.contractor_principal_id = ${context.principal.id} AND link.linked_at <= ${context.now}
    `);
    return result.rows[0];
  }

  async find(context: ExecutionContext, proposalId: string) {
    const result = await this.transaction.execute<RecordedAgreementTerminationProposal>(sql`
      SELECT proposal.id AS "proposalId", proposal.agreement_term_id AS "agreementTermId",
        term.ends_on::text AS "recordedEndsOn", proposal.proposed_ends_on::text AS "proposedEndsOn", proposal.reason
      FROM workforce.agreement_termination_proposals proposal
      JOIN workforce.agreement_terms term
        ON term.organization_id = proposal.organization_id AND term.id = proposal.agreement_term_id
      WHERE proposal.organization_id = ${context.organizationId}::uuid AND proposal.id = ${proposalId}::uuid
        AND proposal.proposed_at <= ${context.now}
    `);
    return result.rows[0];
  }
}
