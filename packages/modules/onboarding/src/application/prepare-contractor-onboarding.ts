import { err, ok, type ExecutionContext, type Result } from '@wyatt/kernel';
import type { ContractorOnboardingPreparation, WorkspaceProfileReader } from '../index.js';

export const PREPARE_CONTRACTOR_ONBOARDING_PERMISSION = 'onboarding.contractor.prepare';

export async function prepareContractorOnboarding(
  context: ExecutionContext,
  workspaceProfiles: WorkspaceProfileReader,
): Promise<Result<ContractorOnboardingPreparation>> {
  if (!context.principal.permissions.includes(PREPARE_CONTRACTOR_ONBOARDING_PERMISSION)) return err({ code: 'forbidden' });

  const profile = await workspaceProfiles.getForOrganization(context);
  if (!profile.ok) return profile;
  if (profile.value.country !== 'US' || !profile.value.contractorSignupApproved) return err({ code: 'forbidden' });
  if (!profile.value.name.trim() || profile.value.enabledServiceRequiredInformation.some(({ field, explanation }) => !field.trim() || !explanation.trim())) {
    return err({ code: 'internal' });
  }

  return ok({
    businessIdentityConfirmation: {
      legalName: {
        suggestedValue: profile.value.name,
        confirmationRequired: true,
        canUseWorkspaceName: true,
        explanationCode: 'contracting-business-identity',
      },
      legalAddress: {
        confirmationRequired: true,
        explanationCode: 'contracting-business-identity',
      },
    },
    additionalSensitiveInformation: profile.value.enabledServiceRequiredInformation,
  });
}
