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

type LinkOutcome = 'linked' | 'not_found' | 'conflict';

export interface ContractorSelfProfileRepository {
  linkAccount(context: ExecutionContext, input: LinkContractorProfileAccountInput): Promise<LinkOutcome>;
  getOwnProfile(context: ExecutionContext): Promise<Pick<ContractorSelfProfile, 'workDetails' | 'occupation'> | undefined>;
}

const CONTRACTOR_PROFILE_ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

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
  if (typeof contractorProfileId !== 'string' || !CONTRACTOR_PROFILE_ID.test(contractorProfileId)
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
  return ok({
    workDetails: profile.workDetails,
    occupation: profile.occupation,
    engagementCategory: 'contractor',
    correctionFields: ['workDetails', 'occupation'],
  });
}
