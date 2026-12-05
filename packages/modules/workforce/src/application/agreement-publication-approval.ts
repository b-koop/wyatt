export type AgreementPublicationApprovalGate = (input: { action: string; subjectId: string }) => Promise<unknown>;

export async function canPublishAgreement(action: string, subjectId: string, approvalGate?: AgreementPublicationApprovalGate): Promise<boolean> {
  const approval = await approvalGate?.({ action, subjectId });
  return !!approval && typeof approval === 'object' && 'configured' in approval && 'status' in approval
    && ((approval.configured === false && approval.status === 'not_required')
      || (approval.configured === true && approval.status === 'approved'));
}
