import { err, ok, type ExecutionContext, type Result } from '@wyatt/kernel';
import type { CreateContractorProfileInput, ContractorProfile, ContractorClassificationReview } from '../index.js';

export const CREATE_CONTRACTOR_PROFILE_PERMISSION = 'workforce.contractor_profile.create';
export const REVIEW_CONTRACTOR_CLASSIFICATION_PERMISSION = 'workforce.contractor_classification.review';

export interface ContractorProfileRepository {
  create(organizationId: ExecutionContext['organizationId'], input: CreateContractorProfileInput): Promise<ContractorProfile>;
  listPending(organizationId: ExecutionContext['organizationId']): Promise<readonly ContractorClassificationReview[]>;
}

export async function createContractorProfile(
  context: ExecutionContext,
  input: CreateContractorProfileInput,
  repository: ContractorProfileRepository,
): Promise<Result<ContractorProfile>> {
  if (!context.principal.permissions.includes(CREATE_CONTRACTOR_PROFILE_PERMISSION)) {
    return err({ code: 'forbidden' });
  }
  return ok(await repository.create(context.organizationId, input));
}

export async function listPendingContractorClassificationReviews(
  context: ExecutionContext,
  repository: ContractorProfileRepository,
): Promise<Result<readonly ContractorClassificationReview[]>> {
  if (!context.principal.permissions.includes(REVIEW_CONTRACTOR_CLASSIFICATION_PERMISSION)) {
    return err({ code: 'forbidden' });
  }
  return ok(await repository.listPending(context.organizationId));
}
