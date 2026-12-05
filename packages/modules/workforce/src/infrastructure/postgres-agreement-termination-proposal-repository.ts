import { sql } from 'drizzle-orm';
import type { DatabaseTransaction } from '@wyatt/db';
import type { ExecutionContext } from '@wyatt/kernel';
import type {
  AgreementTerminationProposalRepository, ProposeAgreementTerminationInput, RecordedAgreementTerminationProposal,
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
