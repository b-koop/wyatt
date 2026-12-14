import { err, ok, type ExecutionContext, type Result } from '@wyatt/kernel';
import { isDateOnly } from '../domain/employee-profile-status.ts';
import type { EmployeeAgreementDraftRepository } from './employee-agreement-draft.ts';

export type ReviewEmployeeWrittenParticularsInput = {
  readonly agreementId: string;
  readonly jurisdiction: 'great_britain' | 'other' | 'unknown';
  readonly coverageConfirmed: boolean;
  readonly employmentStartsOn?: string;
};

export type EmployeeWrittenParticularsReview = {
  readonly agreementId: string;
  readonly statedWorkLocation: string;
  readonly compliance: 'not_verified';
} & (
  | { readonly status: 'principal_statement_due_on_first_day'; readonly dueOn: string }
  | { readonly status: 'outside_review_scope' | 'scope_review_required' }
);

const UUID = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
const firstDayRuleBeginsOn = '2020-04-06';

export async function reviewEmployeeWrittenParticulars(
  context: ExecutionContext,
  input: unknown,
  repository: Pick<EmployeeAgreementDraftRepository, 'find'>,
): Promise<Result<EmployeeWrittenParticularsReview>> {
  if (context.principal.kind !== 'user' || !context.principal.permissions.includes('workforce.employee_written_particulars.review')) {
    return err({ code: 'forbidden' });
  }
  if (!input || typeof input !== 'object') return err({ code: 'invalid_input' });
  const { agreementId, jurisdiction, coverageConfirmed, employmentStartsOn } = input as Record<string, unknown>;
  if (typeof agreementId !== 'string' || !UUID.test(agreementId)
    || (jurisdiction !== 'great_britain' && jurisdiction !== 'other' && jurisdiction !== 'unknown')
    || typeof coverageConfirmed !== 'boolean'
    || (employmentStartsOn !== undefined && (
      typeof employmentStartsOn !== 'string' || employmentStartsOn.startsWith('0000') || !isDateOnly(employmentStartsOn)
    ))) return err({ code: 'invalid_input' });

  const draft = await repository.find(context, agreementId);
  if (!draft) return err({ code: 'not_found' });
  const review = { agreementId, statedWorkLocation: draft.workLocation, compliance: 'not_verified' } as const;
  if (jurisdiction === 'other') return ok({ ...review, status: 'outside_review_scope' });
  if (jurisdiction !== 'great_britain' || !coverageConfirmed || !employmentStartsOn || employmentStartsOn < firstDayRuleBeginsOn) {
    return ok({ ...review, status: 'scope_review_required' });
  }
  return ok({ ...review, status: 'principal_statement_due_on_first_day', dueOn: employmentStartsOn });
}
