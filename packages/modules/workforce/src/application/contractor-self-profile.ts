import { err, ok, type ExecutionContext, type Result } from '@wyatt/kernel';

export interface LinkContractorProfileAccountInput {
  readonly contractorProfileId: string;
  readonly contractorPrincipalId: string;
}

export type ContractorSelfProfile = {
  readonly workDetails: string;
  readonly occupation: string;
  readonly engagementCategory: 'contractor';
  readonly correctionFields: readonly ['workDetails', 'occupation'];
};

export type ContractorProfileReview =
  | { readonly access: 'available'; readonly profile: ContractorSelfProfile }
  | { readonly access: 'unavailable'; readonly message: 'Contractor profile unavailable.' };

export interface SubmitContractorProfileCorrectionRequestInput {
  readonly field: ContractorSelfProfile['correctionFields'][number];
  readonly proposedValue: string;
}

export interface ContractorProfileCorrectionRequest extends SubmitContractorProfileCorrectionRequestInput {
  readonly id: string;
  readonly status: 'pending';
}

type LinkOutcome = 'linked' | 'not_found' | 'conflict';

export interface ContractorSelfProfileRepository {
  linkAccount(context: ExecutionContext, input: LinkContractorProfileAccountInput): Promise<LinkOutcome>;
  submitCorrection(context: ExecutionContext, input: SubmitContractorProfileCorrectionRequestInput): Promise<'not_found' | 'conflict' | ContractorProfileCorrectionRequest>;
  getOwnCorrection(context: ExecutionContext, requestId: string): Promise<ContractorProfileCorrectionRequest | undefined>;
  listCorrections(context: ExecutionContext, profileId: string): Promise<readonly ContractorProfileCorrectionRequest[]>;
  getOwnProfile(context: ExecutionContext, profileId?: string): Promise<Pick<ContractorSelfProfile, 'workDetails' | 'occupation'> | undefined>;
}

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export async function linkContractorProfileAccount(
  context: ExecutionContext,
  input: unknown,
  repository: ContractorSelfProfileRepository,
): Promise<Result<true>> {
  if (context.principal.kind !== 'user' || !context.principal.permissions.includes('workforce.contractor_profile.account_link')) {
    return err({ code: 'forbidden' });
  }
  if (typeof input !== 'object' || input === null || Array.isArray(input)) return err({ code: 'invalid_input' });
  const { contractorProfileId, contractorPrincipalId } = input as Record<string, unknown>;
  if (typeof contractorProfileId !== 'string' || !UUID_PATTERN.test(contractorProfileId)
    || typeof contractorPrincipalId !== 'string' || !contractorPrincipalId
    || contractorPrincipalId !== contractorPrincipalId.trim() || /[\u0000-\u001f\u007f]/.test(contractorPrincipalId)) {
    return err({ code: 'invalid_input' });
  }
  const outcome = await repository.linkAccount(context, { contractorProfileId, contractorPrincipalId });
  return outcome === 'linked' ? ok(true) : err({ code: outcome });
}

export async function getOwnContractorProfile(
  context: ExecutionContext,
  repository: ContractorSelfProfileRepository,
): Promise<Result<ContractorSelfProfile>> {
  if (context.principal.kind !== 'user') return err({ code: 'forbidden' });

  const profile = await repository.getOwnProfile(context);
  if (!profile) return err({ code: 'not_found' });
  return ok(toContractorSelfProfile(profile));
}

export async function reviewContractorProfile(
  context: ExecutionContext,
  input: unknown,
  repository: ContractorSelfProfileRepository,
): Promise<Result<ContractorProfileReview>> {
  if (context.principal.kind !== 'user') return err({ code: 'forbidden' });
  const profileId = input && typeof input === 'object' && 'profileId' in input ? input.profileId : undefined;
  if (typeof profileId !== 'string' || !UUID_PATTERN.test(profileId)) return err({ code: 'invalid_input' });

  const profile = await repository.getOwnProfile(context, profileId);
  return profile
    ? ok({ access: 'available', profile: toContractorSelfProfile(profile) })
    : ok({ access: 'unavailable', message: 'Contractor profile unavailable.' });
}

function toContractorSelfProfile(profile: Pick<ContractorSelfProfile, 'workDetails' | 'occupation'>): ContractorSelfProfile {
  return {
    workDetails: profile.workDetails,
    occupation: profile.occupation,
    engagementCategory: 'contractor',
    correctionFields: ['workDetails', 'occupation'],
  };
}

export async function submitContractorProfileCorrectionRequest(
  context: ExecutionContext,
  input: unknown,
  repository: ContractorSelfProfileRepository,
): Promise<Result<ContractorProfileCorrectionRequest>> {
  if (context.principal.kind !== 'user') return err({ code: 'forbidden' });
  if (typeof input !== 'object' || input === null || Array.isArray(input)) return err({ code: 'invalid_input' });
  const { field, proposedValue } = input as Record<string, unknown>;
  if ((field !== 'workDetails' && field !== 'occupation') || typeof proposedValue !== 'string'
    || !proposedValue.trim() || proposedValue.length > 2000 || proposedValue.includes('\0')) {
    return err({ code: 'invalid_input' });
  }

  const request = await repository.submitCorrection(context, { field, proposedValue: proposedValue.trim() });
  return typeof request === 'string' ? err({ code: request }) : ok(request);
}

export async function getOwnContractorProfileCorrectionRequest(
  context: ExecutionContext,
  input: unknown,
  repository: ContractorSelfProfileRepository,
): Promise<Result<ContractorProfileCorrectionRequest>> {
  if (context.principal.kind !== 'user') return err({ code: 'forbidden' });
  const requestId = input && typeof input === 'object' && 'requestId' in input ? input.requestId : undefined;
  if (typeof requestId !== 'string' || !UUID_PATTERN.test(requestId)) return err({ code: 'invalid_input' });
  const request = await repository.getOwnCorrection(context, requestId);
  return request ? ok(request) : err({ code: 'not_found' });
}

export async function listContractorProfileCorrectionRequests(
  context: ExecutionContext,
  input: unknown,
  repository: ContractorSelfProfileRepository,
): Promise<Result<readonly ContractorProfileCorrectionRequest[]>> {
  if (context.principal.kind !== 'user' || !context.principal.permissions.includes('workforce.contractor_profile.correction_request.review')) {
    return err({ code: 'forbidden' });
  }
  const profileId = input && typeof input === 'object' && 'profileId' in input ? input.profileId : undefined;
  if (typeof profileId !== 'string' || !UUID_PATTERN.test(profileId)) return err({ code: 'invalid_input' });
  return ok(await repository.listCorrections(context, profileId));
}
