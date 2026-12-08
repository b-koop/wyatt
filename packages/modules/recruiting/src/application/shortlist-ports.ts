import type { OrganizationId } from '@wyatt/kernel';
import type { PublishedVacancy } from './vacancy-ports.js';

export interface ShortlistEvidence {
  readonly criterion: string;
  readonly evidence: string;
}

export interface ShortlistDecisionInput {
  readonly vacancyId: string;
  readonly applicationId: string;
  readonly decision: 'shortlisted' | 'not_shortlisted';
  readonly reason: string;
  readonly evidence: readonly ShortlistEvidence[];
}

export interface ShortlistDecision extends ShortlistDecisionInput {
  readonly id: string;
  readonly organizationId: string;
  readonly criteria: readonly string[];
  readonly recordedAt: Date;
}

export interface ShortlistRepository {
  getPublishedVacancy(organizationId: OrganizationId, vacancyId: string): Promise<PublishedVacancy | undefined>;
  getDecision(organizationId: OrganizationId, decisionId: string): Promise<ShortlistDecision | undefined>;
  recordDecision(
    organizationId: OrganizationId,
    input: ShortlistDecisionInput,
    criteria: readonly string[],
    recordedAt: Date,
  ): Promise<ShortlistDecision>;
}
