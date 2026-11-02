import type { OrganizationId } from '@wyatt/kernel';
import type { PublishedVacancy } from './vacancy-ports.js';

export interface AssessmentEvidence {
  readonly criterion: string;
  readonly evidence: string;
}

export interface AssessmentDecisionInput {
  readonly vacancyId: string;
  readonly applicationId: string;
  readonly outcome: string;
  readonly evidence: readonly AssessmentEvidence[];
  readonly requiredReviewerId?: string;
}

export interface AssessmentDecision extends AssessmentDecisionInput {
  readonly id: string;
  readonly organizationId: string;
  readonly criteria: readonly string[];
  readonly recordedAt: Date;
}

export interface AssessmentRepository {
  getPublishedVacancy(organizationId: OrganizationId, vacancyId: string): Promise<PublishedVacancy | undefined>;
  recordOutcome(
    organizationId: OrganizationId,
    input: AssessmentDecisionInput,
    criteria: readonly string[],
    recordedAt: Date,
  ): Promise<AssessmentDecision>;
}
