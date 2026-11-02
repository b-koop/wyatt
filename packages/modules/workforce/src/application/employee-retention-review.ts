import { err, ok, type ExecutionContext, type Result } from '@wyatt/kernel';
import type { EmployeeRetentionReviewInput, EmployeeRetentionReviewRecord } from '../index.js';

export const REVIEW_EMPLOYEE_RECORD_RETENTION_PERMISSION = 'workforce.employee_record.retention_review';

export interface EmployeeRetentionReviewRepository {
  recordReview(
    organizationId: ExecutionContext['organizationId'],
    input: EmployeeRetentionReviewInput,
  ): Promise<EmployeeRetentionReviewRecord | undefined>;
}

export async function reviewEmployeeRecordRetention(
  context: ExecutionContext,
  input: EmployeeRetentionReviewInput,
  repository: EmployeeRetentionReviewRepository,
): Promise<Result<EmployeeRetentionReviewRecord>> {
  if (!context.principal.permissions.includes(REVIEW_EMPLOYEE_RECORD_RETENTION_PERMISSION)) {
    return err({ code: 'forbidden' });
  }
  const review = await repository.recordReview(context.organizationId, input);
  if (!review) return err({ code: 'not_found' });
  return ok(review);
}
