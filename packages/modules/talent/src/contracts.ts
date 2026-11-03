import type { OrganizationId, PrincipalId } from '@wyatt/kernel';

export interface RecordOwnLearningCompletionInput {
  readonly learningReference: string;
  readonly completionDate: string;
}

export interface LearningCompletion {
  readonly id: string;
  readonly organizationId: OrganizationId;
  readonly learnerPrincipalId: PrincipalId;
  readonly learningReference: string;
  readonly status: 'completed';
  readonly completionDate: string;
  readonly recordedAt: Date;
}
