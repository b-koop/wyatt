import { err, ok, type ExecutionContext, type Result } from '@wyatt/kernel';
import { CONTRACTOR_AGREEMENT_SEND_APPROVAL_ACTION, type ContractorAgreementApprovalPolicy } from '../contracts.ts';

export async function getContractorAgreementApprovalPolicy(
  context: ExecutionContext,
  repository: { hasPolicy(organizationId: ExecutionContext['organizationId'], action: string): Promise<boolean> },
): Promise<Result<ContractorAgreementApprovalPolicy>> {
  if (context.principal.kind !== 'user'
    || !context.principal.permissions.includes('workflow.contractor_agreement_approval_policy.read')) {
    return err({ code: 'forbidden' });
  }
  const configured = await repository.hasPolicy(context.organizationId, CONTRACTOR_AGREEMENT_SEND_APPROVAL_ACTION);
  return ok(configured
    ? { source: 'organization_policy', reviewRequired: true }
    : { source: 'no_configured_policy', reviewRequired: false });
}
