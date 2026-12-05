import { sql } from 'drizzle-orm';
import type { DatabaseTransaction } from '@wyatt/db';
import type { ExecutionContext } from '@wyatt/kernel';
import type {
  BenefitElectionDispute, BenefitElectionDisputeRepository, DecideBenefitElectionDisputeInput, SubmitBenefitElectionDisputeInput,
} from '../application/benefit-election-dispute.ts';

const electionOwner = sql`
  FROM workforce.employee_enrollment_elections election
  JOIN workforce.employee_enrollment_offers offer
    ON offer.organization_id = election.organization_id AND offer.id = election.enrollment_id
  JOIN workforce.employee_profile_account_links link
    ON link.organization_id = offer.organization_id AND link.employee_profile_id = offer.employee_profile_id
`;

const electionDispute = sql`
  JOIN workforce.benefit_election_disputes dispute
    ON dispute.organization_id = election.organization_id AND dispute.election_id = election.id
`;

export class PostgresBenefitElectionDisputeRepository implements BenefitElectionDisputeRepository {
  constructor(private readonly transaction: DatabaseTransaction) {}

  async submit(context: ExecutionContext, input: SubmitBenefitElectionDisputeInput): Promise<boolean> {
    const result = await this.transaction.execute(sql`
      INSERT INTO workforce.benefit_election_disputes (organization_id, election_id, explanation, submitted_at)
      SELECT election.organization_id, election.id, ${input.explanation}, ${context.now}
      ${electionOwner}
      WHERE election.organization_id = ${context.organizationId}::uuid AND election.id = ${input.electionId}::uuid
        AND link.employee_principal_id = ${context.principal.id} AND link.linked_at <= ${context.now}
        AND election.submitted_at <= ${context.now}
      ON CONFLICT DO NOTHING
      RETURNING election_id
    `);
    return result.rows.length > 0;
  }

  async decide(context: ExecutionContext, input: DecideBenefitElectionDisputeInput): Promise<boolean> {
    const correctedOptionCode = input.outcome === 'corrected' ? input.correctedOptionCode : null;
    const nextReviewPath = input.outcome === 'upheld' ? input.nextReviewPath : null;
    const result = await this.transaction.execute(sql`
      INSERT INTO workforce.benefit_election_dispute_decisions
        (organization_id, election_id, outcome, reason, corrected_option_code, next_review_path, decided_at, decided_by)
      SELECT election.organization_id, election.id, ${input.outcome}, ${input.reason},
        ${correctedOptionCode}, ${nextReviewPath}, ${context.now}, ${context.principal.id}
      ${electionOwner}
      ${electionDispute}
      WHERE election.organization_id = ${context.organizationId}::uuid AND election.id = ${input.electionId}::uuid
        AND link.employee_principal_id <> ${context.principal.id} AND dispute.submitted_at <= ${context.now}
        AND (${correctedOptionCode}::text IS NULL OR (
          election.option_code <> ${correctedOptionCode}
          AND offer.options @> ${JSON.stringify([{ code: correctedOptionCode }])}::jsonb
        ))
      ON CONFLICT DO NOTHING
      RETURNING election_id
    `);
    return result.rows.length > 0;
  }

  async find(context: ExecutionContext, electionId: string, reviewer: boolean): Promise<BenefitElectionDispute | undefined> {
    const result = await this.transaction.execute<{
      explanation: string; planDocumentReference: string; optionCode: string; effectiveOn: string; submittedAt: string;
      outcome: DecideBenefitElectionDisputeInput['outcome'] | null; reason: string | null; decidedAt: string | null;
      correctedOptionCode: string | null; nextReviewPath: string | null;
    }>(sql`
      SELECT dispute.explanation, offer.plan_document_reference AS "planDocumentReference",
        election.option_code AS "optionCode", offer.election_effective_on::text AS "effectiveOn",
        election.submitted_at AS "submittedAt", decision.outcome, decision.reason, decision.decided_at AS "decidedAt",
        decision.corrected_option_code AS "correctedOptionCode", decision.next_review_path AS "nextReviewPath"
      ${electionOwner}
      ${electionDispute}
      LEFT JOIN workforce.benefit_election_dispute_decisions decision
        ON decision.organization_id = dispute.organization_id AND decision.election_id = dispute.election_id
      WHERE election.organization_id = ${context.organizationId}::uuid AND election.id = ${electionId}::uuid
        AND (${reviewer} OR (link.employee_principal_id = ${context.principal.id} AND link.linked_at <= ${context.now}))
    `);
    const row = result.rows[0];
    if (!row) return undefined;
    const { explanation, planDocumentReference, optionCode, effectiveOn, submittedAt, outcome, reason,
      decidedAt, correctedOptionCode, nextReviewPath } = row;
    const record = { electionId, explanation, planDocumentReference, original: { optionCode, effectiveOn, submittedAt: new Date(submittedAt) } };
    if (!reason || !decidedAt) return record;
    const decisionTime = new Date(decidedAt);
    if (outcome === 'corrected' && correctedOptionCode) {
      return { ...record, decision: { outcome, reason, decidedAt: decisionTime, correctedOptionCode } };
    }
    if (outcome === 'upheld' && nextReviewPath) {
      return { ...record, decision: { outcome, reason, decidedAt: decisionTime, nextReviewPath } };
    }
    return record;
  }
}
