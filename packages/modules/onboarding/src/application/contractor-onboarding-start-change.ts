import { err, ok, type ExecutionContext } from '@wyatt/kernel';
import { isCalendarDate, START_CONTRACTOR_ONBOARDING_PERMISSION } from './start-contractor-onboarding.ts';

export type ReportContractorStartChangeInput = { onboardingId: string; agreedStart: string };
export type RecordContractorStartChangeInput = ReportContractorStartChangeInput & {
  instructionsRequired: boolean;
  amendmentRequired: boolean;
};
export type ContractorStartChangeFollowup = ReportContractorStartChangeInput & {
  instructions: 'outstanding' | 'not_required';
  amendment: 'outstanding' | 'not_required';
};

export interface ContractorOnboardingStartChangeRepository {
  recordAgreement(context: ExecutionContext, input: RecordContractorStartChangeInput): Promise<boolean>;
  report(context: ExecutionContext, input: ReportContractorStartChangeInput): Promise<ContractorStartChangeFollowup | undefined>;
}

function readChange(input: unknown): ReportContractorStartChangeInput | undefined {
  if (!input || typeof input !== 'object') return undefined;
  const { onboardingId, agreedStart } = input as Record<string, unknown>;
  if (typeof onboardingId !== 'string' || !/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(onboardingId)
      || typeof agreedStart !== 'string' || !isCalendarDate(agreedStart)) return undefined;
  return { onboardingId, agreedStart };
}

export async function recordContractorStartChangeAgreement(context: ExecutionContext, input: unknown, repository: ContractorOnboardingStartChangeRepository) {
  if (context.principal.kind !== 'user' || !context.principal.permissions.includes('onboarding.contractor.start_change.record')) {
    return err({ code: 'forbidden' });
  }
  const change = readChange(input);
  if (!change) return err({ code: 'invalid_input' });
  const { instructionsRequired, amendmentRequired } = input as Record<string, unknown>;
  if (typeof instructionsRequired !== 'boolean' || typeof amendmentRequired !== 'boolean') return err({ code: 'invalid_input' });
  return await repository.recordAgreement(context, { ...change, instructionsRequired, amendmentRequired })
    ? ok(true as const) : err({ code: 'conflict' });
}

export async function reportOwnContractorStartChange(context: ExecutionContext, input: unknown, repository: ContractorOnboardingStartChangeRepository) {
  if (context.principal.kind !== 'user' || !context.principal.permissions.includes(START_CONTRACTOR_ONBOARDING_PERMISSION)) {
    return err({ code: 'forbidden' });
  }
  const change = readChange(input);
  if (!change) return err({ code: 'invalid_input' });
  const result = await repository.report(context, change);
  return result ? ok(result) : err({ code: 'not_found' });
}
