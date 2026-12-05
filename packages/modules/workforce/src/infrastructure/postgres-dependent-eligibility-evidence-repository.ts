import { sql } from 'drizzle-orm';
import type { DatabaseTransaction } from '@wyatt/db';
import type { ExecutionContext } from '@wyatt/kernel';
import type {
  DependentEligibilityEvidenceProgress, DependentEligibilityEvidenceCandidate, DependentEligibilityEvidenceRepository, DependentEligibilityEvidenceStatus,
  ReviewDependentEligibilityEvidenceInput, SubmitDependentEligibilityEvidenceInput,
} from '../application/dependent-eligibility-evidence.ts';

const electionOffer = sql`
  JOIN workforce.employee_enrollment_offers offer
    ON offer.organization_id = election.organization_id AND offer.id = election.enrollment_id
  JOIN workforce.employee_profile_account_links link
    ON link.organization_id = offer.organization_id AND link.employee_profile_id = offer.employee_profile_id
`;

const evidenceElection = sql`
  FROM workforce.dependent_eligibility_evidence evidence
  JOIN workforce.employee_enrollment_elections election
    ON election.organization_id = evidence.organization_id AND election.id = evidence.election_id
  ${electionOffer}
`;

const optionRequirement = sql`
  CROSS JOIN LATERAL jsonb_array_elements(offer.options) AS item(option)
`;

export class PostgresDependentEligibilityEvidenceRepository implements DependentEligibilityEvidenceRepository {
  constructor(private readonly transaction: DatabaseTransaction) {}

  async submit(context: ExecutionContext, input: SubmitDependentEligibilityEvidenceInput): Promise<string | undefined> {
    const result = await this.transaction.execute<{ id: string }>(sql`
      INSERT INTO workforce.dependent_eligibility_evidence (organization_id, election_id, declaration, submitted_at)
      SELECT election.organization_id, election.id, ${input.declaration}, ${context.now}
      FROM workforce.employee_enrollment_elections election
      ${electionOffer}
      ${optionRequirement}
      WHERE election.organization_id = ${context.organizationId}::uuid AND election.id = ${input.electionId}::uuid
        AND election.submitted_at <= ${context.now} AND link.linked_at <= ${context.now}
        AND link.employee_principal_id = ${context.principal.id}
        AND option ->> 'code' = election.option_code AND option ? 'dependentEvidenceRequirement'
      RETURNING id
    `);
    return result.rows[0]?.id;
  }

  async findOwn(context: ExecutionContext, evidenceId: string): Promise<DependentEligibilityEvidenceStatus | undefined> {
    const result = await this.transaction.execute<{
      evidenceId: string; electionId: string;
      outcome: ReviewDependentEligibilityEvidenceInput['outcome'] | null; reviewReason: string | null;
    }>(sql`
      SELECT evidence.id AS "evidenceId", evidence.election_id AS "electionId",
        review.outcome, review.reason AS "reviewReason"
      ${evidenceElection}
      LEFT JOIN workforce.dependent_eligibility_evidence_reviews review
        ON review.organization_id = evidence.organization_id AND review.evidence_id = evidence.id
      WHERE evidence.organization_id = ${context.organizationId}::uuid AND evidence.id = ${evidenceId}::uuid
        AND link.employee_principal_id = ${context.principal.id} AND link.linked_at <= ${context.now}
    `);
    if (!result.rows[0]) return undefined;
    const { outcome, reviewReason, ...record } = result.rows[0];
    return outcome && reviewReason !== null
      ? { ...record, status: outcome, reviewReason, coverageStatus: 'unconfirmed' }
      : { ...record, status: 'pending', coverageStatus: 'unconfirmed' };
  }

  async findProgress(context: ExecutionContext, evidenceId: string): Promise<DependentEligibilityEvidenceProgress | undefined> {
    const result = await this.transaction.execute<DependentEligibilityEvidenceProgress>(sql`
      SELECT evidence.id AS "evidenceId", COALESCE(review.outcome, 'pending') AS status
      FROM workforce.dependent_eligibility_evidence evidence
      LEFT JOIN workforce.dependent_eligibility_evidence_reviews review
        ON review.organization_id = evidence.organization_id AND review.evidence_id = evidence.id
        AND review.reviewed_at <= ${context.now}
      WHERE evidence.organization_id = ${context.organizationId}::uuid AND evidence.id = ${evidenceId}::uuid
        AND evidence.submitted_at <= ${context.now}
    `);
    return result.rows[0];
  }

  async findForReview(context: ExecutionContext, evidenceId: string): Promise<DependentEligibilityEvidenceCandidate | undefined> {
    const result = await this.transaction.execute<Readonly<DependentEligibilityEvidenceCandidate>>(sql`
      SELECT evidence.id AS "evidenceId", evidence.election_id AS "electionId", evidence.declaration,
        option ->> 'dependentEvidenceRequirement' AS requirement
      ${evidenceElection}
      ${optionRequirement}
      WHERE evidence.organization_id = ${context.organizationId}::uuid AND evidence.id = ${evidenceId}::uuid
        AND option ->> 'code' = election.option_code AND link.employee_principal_id <> ${context.principal.id}
    `);
    return result.rows[0];
  }

  async review(context: ExecutionContext, input: ReviewDependentEligibilityEvidenceInput): Promise<boolean> {
    const result = await this.transaction.execute(sql`
      INSERT INTO workforce.dependent_eligibility_evidence_reviews
        (organization_id, evidence_id, outcome, reason, reviewed_at, reviewed_by)
      SELECT evidence.organization_id, evidence.id, ${input.outcome}, ${input.reason}, ${context.now}, ${context.principal.id}
      ${evidenceElection}
      WHERE evidence.organization_id = ${context.organizationId}::uuid AND evidence.id = ${input.evidenceId}::uuid
        AND evidence.submitted_at <= ${context.now} AND link.employee_principal_id <> ${context.principal.id}
      ON CONFLICT DO NOTHING
      RETURNING evidence_id
    `);
    return result.rows.length > 0;
  }
}
