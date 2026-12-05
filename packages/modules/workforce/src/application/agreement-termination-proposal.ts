import { err, ok, type ExecutionContext, type Result } from '@wyatt/kernel';
import { isDateOnly } from '../domain/employee-profile-status.ts';

export type ProposeAgreementTerminationInput = {
  readonly agreementTermId: string;
  readonly proposedEndsOn: string;
  readonly reason: string;
};

export type RecordedAgreementTerminationProposal = ProposeAgreementTerminationInput & {
  readonly proposalId: string;
  readonly recordedEndsOn: string;
};

export type AgreementTerminationProposal = RecordedAgreementTerminationProposal & {
  readonly status: 'proposed';
  readonly notice: 'pending_policy_review';
  readonly finalPayment: 'pending_policy_review';
  readonly access: 'pending_policy_review';
};

export type PublishContractorTerminationNoticeInput = {
  readonly proposalId: string;
  readonly noticeText: string;
};

export type OwnContractorTerminationNotice = PublishContractorTerminationNoticeInput & {
  readonly recordedEndsOn: string;
  readonly proposedEndsOn: string;
  readonly terminationStatus: 'proposed';
  readonly noticeRights: 'requires_assessment';
  readonly paymentRights: 'requires_assessment';
  readonly disputeRights: 'requires_assessment';
};

type RecordedContractorNotice = Pick<OwnContractorTerminationNotice, 'proposalId' | 'noticeText' | 'recordedEndsOn' | 'proposedEndsOn'>;

export interface AgreementTerminationProposalRepository {
  propose(context: ExecutionContext, input: ProposeAgreementTerminationInput): Promise<string | undefined>;
  publishNotice(context: ExecutionContext, input: PublishContractorTerminationNoticeInput): Promise<'published' | 'not_found' | 'conflict'>;
  findPublishedForContractor(context: ExecutionContext, proposalId: string): Promise<RecordedContractorNotice | undefined>;
  find(context: ExecutionContext, proposalId: string): Promise<RecordedAgreementTerminationProposal | undefined>;
}

const UUID = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

export async function proposeAgreementTermination(
  context: ExecutionContext,
  input: unknown,
  repository: AgreementTerminationProposalRepository,
): Promise<Result<string>> {
  if (context.principal.kind !== 'user' || !context.principal.permissions.includes('workforce.agreement_termination.propose')) {
    return err({ code: 'forbidden' });
  }
  if (!input || typeof input !== 'object') return err({ code: 'invalid_input' });
  const { agreementTermId, proposedEndsOn, reason } = input as Record<string, unknown>;
  if (typeof agreementTermId !== 'string' || !UUID.test(agreementTermId)
    || typeof proposedEndsOn !== 'string' || proposedEndsOn.startsWith('0000') || !isDateOnly(proposedEndsOn)
    || typeof reason !== 'string' || !reason.trim() || reason.length > 2000 || reason.includes('\0')) {
    return err({ code: 'invalid_input' });
  }
  const proposalId = await repository.propose(context, { agreementTermId, proposedEndsOn, reason: reason.trim() });
  return proposalId ? ok(proposalId) : err({ code: 'not_found' });
}

export async function getAgreementTerminationProposal(
  context: ExecutionContext,
  input: unknown,
  repository: AgreementTerminationProposalRepository,
): Promise<Result<AgreementTerminationProposal>> {
  if (context.principal.kind !== 'user' || !context.principal.permissions.includes('workforce.agreement_termination.read')) {
    return err({ code: 'forbidden' });
  }
  const id = input && typeof input === 'object' && 'proposalId' in input ? input.proposalId : undefined;
  if (typeof id !== 'string' || !UUID.test(id)) return err({ code: 'invalid_input' });
  const proposal = await repository.find(context, id);
  return proposal ? ok({
    ...proposal, status: 'proposed', notice: 'pending_policy_review', finalPayment: 'pending_policy_review', access: 'pending_policy_review',
  }) : err({ code: 'not_found' });
}

export async function publishContractorTerminationNotice(
  context: ExecutionContext,
  input: unknown,
  repository: AgreementTerminationProposalRepository,
): Promise<Result<true>> {
  if (context.principal.kind !== 'user' || !context.principal.permissions.includes('workforce.contractor_termination_notice.publish')) {
    return err({ code: 'forbidden' });
  }
  if (!input || typeof input !== 'object') return err({ code: 'invalid_input' });
  const { proposalId, noticeText } = input as Record<string, unknown>;
  if (typeof proposalId !== 'string' || !UUID.test(proposalId)
    || typeof noticeText !== 'string' || !noticeText.trim() || noticeText.length > 4000 || noticeText.includes('\0')) {
    return err({ code: 'invalid_input' });
  }
  const result = await repository.publishNotice(context, { proposalId, noticeText: noticeText.trim() });
  return result === 'published' ? ok(true) : err({ code: result });
}

export async function getOwnContractorTerminationNotice(
  context: ExecutionContext,
  input: unknown,
  repository: AgreementTerminationProposalRepository,
): Promise<Result<OwnContractorTerminationNotice>> {
  if (context.principal.kind !== 'user') return err({ code: 'forbidden' });
  const id = input && typeof input === 'object' && 'proposalId' in input ? input.proposalId : undefined;
  if (typeof id !== 'string' || !UUID.test(id)) return err({ code: 'invalid_input' });
  const notice = await repository.findPublishedForContractor(context, id);
  return notice ? ok({
    ...notice, terminationStatus: 'proposed', noticeRights: 'requires_assessment',
    paymentRights: 'requires_assessment', disputeRights: 'requires_assessment',
  }) : err({ code: 'not_found' });
}
