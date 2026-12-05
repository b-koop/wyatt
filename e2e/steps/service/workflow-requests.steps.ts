import { expect } from '@playwright/test';
import { Given, When, Then } from '../../support/fixtures';
import { WorkforceScenario } from '../../support/workforce-scenario';

Given('a worker needs an action from another business area', async ({ workforceScenario }) => {
  await workforceScenario.setUpBusinessRequestRoute();
});

When('the worker submits the request with its supporting information', async ({ workforceScenario }) => {
  expect(await workforceScenario.submitBusinessRequest({ supportingInformation: ' ' })).toEqual({
    ok: false, error: { code: 'invalid_input' },
  });
  expect(await workforceScenario.submitBusinessRequest({ businessArea: 'Unconfigured Area' })).toEqual({
    ok: false, error: { code: 'conflict' },
  });
  expect(await workforceScenario.submitBusinessRequest()).toEqual({ ok: true, value: expect.any(String) });
  expect(await workforceScenario.submitBusinessRequest({ supportingInformation: 'Replacement supporting information' })).toEqual({
    ok: false, error: { code: 'conflict' },
  });
});

Then('the worker can see that the request was received, along with the owner of the next step', async ({ workforceScenario }) => {
  expect(await workforceScenario.readBusinessRequest(false)).toEqual({ ok: false, error: { code: 'not_found' } });
  expect(await workforceScenario.readBusinessRequest()).toEqual({
    ok: true,
    value: {
      ...workforceScenario.businessRequest,
      id: expect.any(String),
      status: 'received',
      nextStepOwner: workforceScenario.businessRequestNextStepOwner,
      receivedAt: expect.any(Date),
    },
  });
});

Given('a worker has submitted a request that needs review', async ({ workforceScenario }) => {
  await workforceScenario.setUpAwaitingBusinessDecision();
});

When('the worker checks the request status', async ({ workforceScenario }) => {
  expect(await workforceScenario.readBusinessRequest(false)).toEqual({ ok: false, error: { code: 'not_found' } });
  expect(await workforceScenario.readBusinessRequest()).toMatchObject({
    ok: true, value: { status: 'awaiting_decision', moreInformationNeeded: false },
  });
});

Then('the worker can distinguish a pending decision from a completed decision', async ({ workforceScenario }) => {
  expect(await workforceScenario.requestBusinessInformation(false)).toEqual({ ok: false, error: { code: 'conflict' } });
  expect(await workforceScenario.requestBusinessInformation()).toEqual({ ok: true, value: true });
  expect(await workforceScenario.decideBusinessApproval()).toEqual({ ok: false, error: { code: 'conflict' } });
  expect(await workforceScenario.readBusinessRequest()).toMatchObject({
    ok: true,
    value: {
      status: 'awaiting_decision',
      moreInformationNeeded: true,
      informationQuestion: workforceScenario.businessInformationQuestion,
    },
  });
});

Then('the worker can see whether more information is needed', async ({ workforceScenario }) => {
  expect(await workforceScenario.supplyBusinessInformation(false)).toEqual({ ok: false, error: { code: 'conflict' } });
  expect(await workforceScenario.supplyBusinessInformation()).toEqual({ ok: true, value: true });
  expect(await workforceScenario.readBusinessRequest()).toMatchObject({
    ok: true, value: { status: 'awaiting_decision', moreInformationNeeded: false },
  });
  expect(await workforceScenario.decideBusinessApproval()).toMatchObject({ ok: true });
  expect(await workforceScenario.readBusinessRequest()).toMatchObject({
    ok: true, value: { status: 'completed', decision: 'approved', moreInformationNeeded: false },
  });
});

Given('an approver finds that a request lacks information needed for a decision', async ({ workforceScenario }) => {
  await workforceScenario.setUpAwaitingBusinessDecision();
});

When('the approver asks for the missing information', async ({ workforceScenario }) => {
  expect(await workforceScenario.requestBusinessInformation(true, ' ')).toEqual({ ok: false, error: { code: 'invalid_input' } });
  expect(await workforceScenario.requestBusinessInformation()).toEqual({ ok: true, value: true });
  expect(await workforceScenario.requestBusinessInformation(true, 'Replacement question')).toEqual({
    ok: false, error: { code: 'conflict' },
  });
});

Then('the requester can see what information is needed; no final decision has been recorded', async ({ workforceScenario }) => {
  expect(await workforceScenario.decideBusinessApproval()).toEqual({ ok: false, error: { code: 'conflict' } });
  expect(await workforceScenario.readBusinessRequest()).toEqual({
    ok: true,
    value: {
      ...workforceScenario.businessRequest,
      id: expect.any(String),
      status: 'awaiting_decision',
      nextStepOwner: workforceScenario.businessRequestNextStepOwner,
      receivedAt: expect.any(Date),
      moreInformationNeeded: true,
      informationQuestion: workforceScenario.businessInformationQuestion,
    },
  });
});

Given('a worker can view a request but cannot view all of its supporting information', async ({ workforceScenario }) => {
  await workforceScenario.setUpRestrictedBusinessRequest();
  expect(await workforceScenario.readBusinessRequest(true, true)).toMatchObject({
    ok: true, value: { restrictedInformation: workforceScenario.restrictedBusinessInformation },
  });
});

When('the worker opens the request', async ({ workforceScenario }) => {
  workforceScenario.limitedBusinessRequest = await workforceScenario.readBusinessRequest();
});

Then('the worker sees only information they are authorized to view', async ({ workforceScenario }) => {
  expect(await workforceScenario.readBusinessRequest(false, true)).toEqual({ ok: false, error: { code: 'not_found' } });
  expect(JSON.stringify(workforceScenario.limitedBusinessRequest)).not.toContain(workforceScenario.restrictedBusinessInformation);
});

Then('the worker can see how to request access or help without receiving restricted details', async ({ workforceScenario }) => {
  expect(workforceScenario.limitedBusinessRequest).toEqual({
    ok: true,
    value: {
      ...workforceScenario.businessRequest,
      id: expect.any(String),
      status: 'received',
      nextStepOwner: workforceScenario.businessRequestNextStepOwner,
      receivedAt: expect.any(Date),
      accessHelp: {
        code: 'supporting_information_restricted',
        message: 'Contact the intake owner for help or to ask about access.',
        contact: workforceScenario.businessRequestNextStepOwner,
      },
    },
  });
});

Given("an approver's permission to view sensitive request information has been revoked", async ({ workforceScenario }) => {
  await workforceScenario.setUpRestrictedBusinessApproval();
  expect(await workforceScenario.changeRestrictedReviewAccess('grant')).toEqual({ ok: true, value: true });
  expect(await workforceScenario.readRestrictedBusinessReview()).toEqual({
    ok: true, value: { access: 'available', information: workforceScenario.restrictedBusinessInformation },
  });
  expect(await workforceScenario.changeRestrictedReviewAccess('revoke')).toEqual({ ok: true, value: true });
});

When('the approver attempts to review that information', async ({ workforceScenario }) => {
  workforceScenario.restrictedBusinessReview = await workforceScenario.readRestrictedBusinessReview();
});

Then('the information is not shown', async ({ workforceScenario }) => {
  expect(await workforceScenario.readRestrictedBusinessReview(false)).toEqual({ ok: false, error: { code: 'not_found' } });
  expect(JSON.stringify(workforceScenario.restrictedBusinessReview)).not.toContain(workforceScenario.restrictedBusinessInformation);
});

Then('the approver can see that access is unavailable, plus how to seek authorized review', async ({ workforceScenario }) => {
  expect(workforceScenario.restrictedBusinessReview).toEqual({
    ok: true,
    value: {
      access: 'unavailable',
      message: 'Contact the intake owner to seek authorized review.',
      contact: workforceScenario.businessRequestNextStepOwner,
    },
  });
});

Given('a record is approved for transfer, with current authorization from the receiving party', async ({ workforceScenario }) => {
  await workforceScenario.setUpAwaitingBusinessDecision();
  expect(await workforceScenario.authorizeBusinessTransfer()).toEqual({ ok: true, value: true });
  expect(await workforceScenario.sendBusinessTransfer()).toEqual({ ok: false, error: { code: 'conflict' } });
  expect(await workforceScenario.decideBusinessApproval()).toMatchObject({ ok: true });
});

When('the integration administrator sends the approved record', async ({ workforceScenario }) => {
  expect(await workforceScenario.sendBusinessTransfer(false)).toEqual({ ok: false, error: { code: 'conflict' } });
  expect(await workforceScenario.sendBusinessTransfer(true, true)).toEqual({ ok: false, error: { code: 'conflict' } });
  expect(await workforceScenario.sendBusinessTransfer()).toEqual({ ok: true, value: expect.any(String) });
  expect(await workforceScenario.sendBusinessTransfer()).toEqual({ ok: false, error: { code: 'conflict' } });
});

Then('the transfer result is visible to the responsible teams', async ({ workforceScenario }) => {
  const senderResult = await workforceScenario.readBusinessTransferResult();
  expect(senderResult).toEqual({
    ok: true,
    value: { transferId: expect.any(String), status: 'awaiting_acknowledgement', sentAt: expect.any(Date) },
  });
  expect(await workforceScenario.readBusinessTransferResult(true)).toEqual(senderResult);
});

Then('the result does not expose more record information than those teams are authorized to see', async ({ workforceScenario }) => {
  expect(await workforceScenario.readBusinessTransferInbox(false)).toEqual({ ok: false, error: { code: 'not_found' } });
  const { requestReference, businessArea, description } = workforceScenario.businessRequest;
  expect(await workforceScenario.readBusinessTransferInbox()).toEqual({
    ok: true,
    value: {
      transferId: expect.any(String),
      status: 'awaiting_acknowledgement',
      sentAt: expect.any(Date),
      record: { requestReference, businessArea, description },
    },
  });
});

Given('a sent record has no acknowledgement by the agreed review point', async ({ workforceScenario }) => {
  await workforceScenario.setUpAwaitingBusinessDecision();
  expect(await workforceScenario.authorizeBusinessTransfer(30_000)).toEqual({ ok: true, value: true });
  expect(await workforceScenario.decideBusinessApproval()).toMatchObject({ ok: true });
  expect(await workforceScenario.sendBusinessTransfer()).toMatchObject({ ok: true });
  expect(await workforceScenario.readOutstandingBusinessTransfers(false)).toEqual({ ok: true, value: [] });
});

When('the integration administrator reviews outstanding transfers', async ({ workforceScenario }) => {
  expect(await workforceScenario.readOutstandingBusinessTransfers(true)).toEqual({
    ok: true,
    value: [expect.objectContaining({ reviewBy: workforceScenario.transferReviewBy })],
  });
});

Then('the record is visible as unresolved rather than confirmed complete', async ({ workforceScenario }) => {
  expect(await workforceScenario.readOutstandingBusinessTransfers(true)).toMatchObject({
    ok: true,
    value: [{ status: 'unresolved' }],
  });
});

Then('the responsible team can identify the next recovery action', async ({ workforceScenario }) => {
  const result = await workforceScenario.readBusinessTransferResult();
  if (!result.ok) throw new Error('Expected a visible transfer result');
  expect(await workforceScenario.readOutstandingBusinessTransfers(true)).toEqual({
    ok: true,
    value: [{
      transferId: result.value.transferId,
      status: 'unresolved',
      sentAt: result.value.sentAt,
      reviewBy: workforceScenario.transferReviewBy,
      nextAction: 'confirm_receipt_with_recipient',
    }],
  });
  expect(await workforceScenario.acknowledgeBusinessTransfer(false)).toEqual({ ok: false, error: { code: 'conflict' } });
  expect(await workforceScenario.acknowledgeBusinessTransfer(true)).toEqual({ ok: true, value: true });
  expect(await workforceScenario.readOutstandingBusinessTransfers(true)).toEqual({ ok: true, value: [] });
  expect(await workforceScenario.readBusinessTransferResult()).toMatchObject({
    ok: true,
    value: { status: 'acknowledged', acknowledgedAt: workforceScenario.transferReviewBy },
  });
});

Given('a transfer may have been received already or arrives after its business deadline', async ({ workforceScenario }) => {
  const alreadyReceived = new WorkforceScenario();
  try {
    await alreadyReceived.setUpAwaitingBusinessDecision();
    expect(await alreadyReceived.authorizeBusinessTransfer(45_000, 30_000)).toEqual({ ok: true, value: true });
    expect(await alreadyReceived.decideBusinessApproval()).toMatchObject({ ok: true });
    const sent = await alreadyReceived.sendBusinessTransfer();
    if (!sent.ok) throw new Error('Expected a sent transfer');
    expect(await alreadyReceived.acknowledgeBusinessTransfer(true, true)).toEqual({ ok: false, error: { code: 'conflict' } });
    expect(await alreadyReceived.acknowledgeBusinessTransfer(true)).toEqual({ ok: true, value: true });
    const originalReceipt = await alreadyReceived.readBusinessTransferResult();
    expect(originalReceipt).toMatchObject({
      ok: true, value: { transferId: sent.value, status: 'acknowledged', acknowledgedAt: alreadyReceived.transferReviewBy },
    });
    expect(await alreadyReceived.sendBusinessTransfer()).toEqual({ ok: false, error: { code: 'conflict' } });
    expect(await alreadyReceived.acknowledgeBusinessTransfer(true)).toEqual({ ok: false, error: { code: 'conflict' } });
    expect(await alreadyReceived.readBusinessTransferResult()).toEqual(originalReceipt);
  } finally {
    await alreadyReceived.close();
  }

  await workforceScenario.setUpAwaitingBusinessDecision();
  expect(await workforceScenario.authorizeBusinessTransfer(45_000, 30_000)).toEqual({ ok: true, value: true });
  expect(await workforceScenario.decideBusinessApproval()).toMatchObject({ ok: true });
  expect(await workforceScenario.sendBusinessTransfer(true, false, 31_000)).toMatchObject({ ok: true });
});

When('the integration administrator reconciles it with the receiving team', async ({ workforceScenario }) => {
  expect(await workforceScenario.acknowledgeBusinessTransfer(true)).toEqual({ ok: false, error: { code: 'conflict' } });
  expect(await workforceScenario.acknowledgeBusinessTransfer(false, true)).toEqual({ ok: false, error: { code: 'conflict' } });
  expect(await workforceScenario.acknowledgeBusinessTransfer(true, true)).toEqual({ ok: true, value: true });
});

Then('the existing receipt or the late-arrival decision is visible', async ({ workforceScenario }) => {
  const outcome = await workforceScenario.readBusinessTransferResult();
  expect(outcome).toEqual({
    ok: true,
    value: {
      transferId: expect.any(String), status: 'late_rejected', sentAt: expect.any(Date),
      decidedAt: workforceScenario.transferReviewBy,
    },
  });
  expect(await workforceScenario.readBusinessTransferResult(true)).toEqual(outcome);
});

Then('the record is not presented as a confirmed new business action without reconciliation', async ({ workforceScenario }) => {
  const outcome = await workforceScenario.readBusinessTransferResult();
  expect(await workforceScenario.sendBusinessTransfer(true, false, 46_000)).toEqual({ ok: false, error: { code: 'conflict' } });
  expect(await workforceScenario.acknowledgeBusinessTransfer(true, true)).toEqual({ ok: false, error: { code: 'conflict' } });
  expect(await workforceScenario.readBusinessTransferResult()).toEqual(outcome);
  expect(await workforceScenario.readOutstandingBusinessTransfers(true)).toEqual({ ok: true, value: [] });
});

Given('the receiving team reports that a transferred value has an unsupported format or a different business meaning', async ({ workforceScenario }) => {
  await workforceScenario.setUpAwaitingBusinessDecision();
  expect(await workforceScenario.authorizeBusinessTransfer()).toEqual({ ok: true, value: true });
  expect(await workforceScenario.decideBusinessApproval()).toMatchObject({ ok: true });
  expect(await workforceScenario.sendBusinessTransfer()).toMatchObject({ ok: true });
  expect(await workforceScenario.reportBusinessTransferMismatch(false)).toEqual({ ok: false, error: { code: 'conflict' } });
  expect(await workforceScenario.reportBusinessTransferMismatch()).toEqual({ ok: true, value: true });
});

When('the integration administrator reviews the disputed record with both business owners', async ({ workforceScenario }) => {
  const dispute = await workforceScenario.readBusinessTransferMismatch('sender');
  expect(dispute).toEqual({
    ok: true,
    value: {
      transferId: expect.any(String), field: 'businessArea', originalValue: workforceScenario.businessRequest.businessArea,
      reason: 'different_meaning', status: 'unresolved',
    },
  });
  expect(await workforceScenario.readBusinessTransferMismatch('recipient')).toEqual(dispute);
  expect(await workforceScenario.readBusinessTransferMismatch('unrelated')).toEqual({ ok: false, error: { code: 'not_found' } });
});

const correctedBusinessArea = 'Facilities Operations';

Then('the record remains visibly unresolved until an authorized correction or mapping decision is recorded', async ({ workforceScenario }) => {
  expect(await workforceScenario.resolveBusinessTransferMismatch(correctedBusinessArea, true)).toEqual({ ok: false, error: { code: 'conflict' } });
  expect(await workforceScenario.resolveBusinessTransferMismatch(' ')).toEqual({ ok: false, error: { code: 'invalid_input' } });
  expect(await workforceScenario.readBusinessTransferMismatch('sender')).toMatchObject({ ok: true, value: { status: 'unresolved' } });
  expect(await workforceScenario.resolveBusinessTransferMismatch(correctedBusinessArea)).toEqual({ ok: true, value: true });
  expect(await workforceScenario.resolveBusinessTransferMismatch('Another value')).toEqual({ ok: false, error: { code: 'conflict' } });
});

Then('the original value remains available to authorized reviewers; the agreed disposition remains available to them as well', async ({ workforceScenario }) => {
  const dispute = await workforceScenario.readBusinessTransferMismatch('sender');
  expect(dispute).toEqual({
    ok: true,
    value: {
      transferId: expect.any(String), field: 'businessArea', originalValue: workforceScenario.businessRequest.businessArea,
      reason: 'different_meaning', status: 'resolved', correctedValue: correctedBusinessArea, decidedAt: expect.any(Date),
    },
  });
  expect(await workforceScenario.readBusinessTransferMismatch('recipient')).toEqual(dispute);
  expect(await workforceScenario.readBusinessTransferInbox()).toMatchObject({
    ok: true, value: { record: { businessArea: workforceScenario.businessRequest.businessArea } },
  });
});

Given('the permission for a record transfer has been revoked before the transfer is authorized', async ({ workforceScenario }) => {
  await workforceScenario.setUpAwaitingBusinessDecision();
  expect(await workforceScenario.authorizeBusinessTransfer()).toEqual({ ok: true, value: true });
  expect(await workforceScenario.revokeBusinessTransferPermission(false)).toEqual({ ok: false, error: { code: 'forbidden' } });
  expect(await workforceScenario.readBusinessTransferBlock()).toEqual({ ok: false, error: { code: 'not_found' } });
  expect(await workforceScenario.revokeBusinessTransferPermission()).toEqual({ ok: true, value: true });
  expect(await workforceScenario.decideBusinessApproval()).toMatchObject({ ok: true });
});

When('the integration administrator reviews the pending transfer', async ({ workforceScenario }) => {
  expect(await workforceScenario.readBusinessTransferBlock()).toMatchObject({
    ok: true, value: { status: 'blocked', reason: 'permission_revoked' },
  });
});

Then('the record is not sent under the revoked permission', async ({ workforceScenario }) => {
  expect(await workforceScenario.sendBusinessTransfer()).toEqual({ ok: false, error: { code: 'conflict' } });
  expect(await workforceScenario.authorizeBusinessTransfer()).toEqual({ ok: false, error: { code: 'conflict' } });
  expect(await workforceScenario.sendBusinessTransfer()).toEqual({ ok: false, error: { code: 'conflict' } });
});

Then('the responsible team can see the transfer block, with the access reviewer identified', async ({ workforceScenario }) => {
  const block = await workforceScenario.readBusinessTransferBlock();
  expect(block).toEqual({
    ok: true,
    value: {
      status: 'blocked', reason: 'permission_revoked', revokedAt: expect.any(Date),
      accessReviewerPrincipalId: workforceScenario.transferAccessReviewerId,
    },
  });
  expect(await workforceScenario.readBusinessTransferBlock('recipient')).toEqual(block);
  expect(await workforceScenario.readBusinessTransferBlock('unrelated')).toEqual({ ok: false, error: { code: 'not_found' } });
});

Given('some records in a transfer group have acknowledgements while others have failed', async ({ workforceScenario }) => {
  await workforceScenario.setUpAwaitingBusinessDecision();
  expect(await workforceScenario.authorizeBusinessTransfer(45_000)).toEqual({ ok: true, value: true });
  expect(await workforceScenario.decideBusinessApproval()).toMatchObject({ ok: true });
  expect(await workforceScenario.sendBusinessTransfer()).toMatchObject({ ok: true });
  expect(await workforceScenario.acknowledgeBusinessTransfer(true)).toEqual({ ok: true, value: true });
  expect(await workforceScenario.markBusinessTransferFailed()).toEqual({ ok: false, error: { code: 'conflict' } });
  workforceScenario.exchangeRecords.push(workforceScenario.currentBusinessTransferTarget);

  for (const reference of ['WORKFLOW-202', 'WORKFLOW-203']) {
    await workforceScenario.submitBusinessRequestForApproval(reference);
    expect(await workforceScenario.authorizeBusinessTransfer()).toEqual({ ok: true, value: true });
    expect(await workforceScenario.decideBusinessApproval()).toMatchObject({ ok: true });
    expect(await workforceScenario.markBusinessTransferFailed()).toEqual({ ok: true, value: true });
    workforceScenario.exchangeRecords.push(workforceScenario.currentBusinessTransferTarget);
  }
});

When('the integration administrator reconciles the group', async ({ workforceScenario }) => {
  const [acknowledged, approvedForRecovery] = workforceScenario.exchangeRecords;
  expect(await workforceScenario.reconcileBusinessTransferGroup(true)).toEqual({ ok: false, error: { code: 'not_found' } });
  expect(await workforceScenario.approveBusinessTransferRecovery(acknowledged)).toEqual({ ok: false, error: { code: 'conflict' } });
  expect(await workforceScenario.sendBusinessTransfer(true, false, 0, approvedForRecovery.requestId)).toEqual({ ok: false, error: { code: 'conflict' } });
  expect(await workforceScenario.approveBusinessTransferRecovery(approvedForRecovery, false)).toEqual({ ok: false, error: { code: 'conflict' } });
  expect(await workforceScenario.approveBusinessTransferRecovery(approvedForRecovery)).toEqual({ ok: true, value: true });
});

Then('acknowledged records are distinguishable from failed records', async ({ workforceScenario }) => {
  const [acknowledged, approvedForRecovery, held] = workforceScenario.exchangeRecords;
  expect(await workforceScenario.reconcileBusinessTransferGroup()).toEqual({
    ok: true,
    value: [
      { ...acknowledged, status: 'acknowledged', availableForRecovery: false },
      { ...approvedForRecovery, status: 'failed', availableForRecovery: true },
      { ...held, status: 'failed', availableForRecovery: false },
    ],
  });
  expect(await workforceScenario.reconcileBusinessTransferGroup(false, true)).toMatchObject({
    ok: true, value: [{ availableForRecovery: false }, { availableForRecovery: false }, { availableForRecovery: false }],
  });
});

Then('only records approved for recovery are available for a further transfer', async ({ workforceScenario }) => {
  const [acknowledged, approvedForRecovery, held] = workforceScenario.exchangeRecords;
  for (const record of [acknowledged, held]) {
    expect(await workforceScenario.sendBusinessTransfer(true, false, 0, record.requestId)).toEqual({ ok: false, error: { code: 'conflict' } });
  }
  expect(await workforceScenario.sendBusinessTransfer(true, false, 0, approvedForRecovery.requestId)).toMatchObject({ ok: true });
  expect(await workforceScenario.sendBusinessTransfer(true, false, 0, approvedForRecovery.requestId)).toEqual({ ok: false, error: { code: 'conflict' } });
  expect(await workforceScenario.reconcileBusinessTransferGroup()).toMatchObject({
    ok: true, value: [
      { status: 'acknowledged', availableForRecovery: false },
      { status: 'awaiting_acknowledgement', availableForRecovery: false },
      { status: 'failed', availableForRecovery: false },
    ],
  });
});

Given('a transfer fails, requiring human review', async ({ workforceScenario }) => {
  await workforceScenario.setUpAwaitingBusinessDecision();
  expect(await workforceScenario.authorizeBusinessTransfer(45_000)).toEqual({ ok: true, value: true });
  expect(await workforceScenario.decideBusinessApproval()).toMatchObject({ ok: true });
  expect(await workforceScenario.sendBusinessTransfer()).toMatchObject({ ok: true });
  expect(await workforceScenario.acknowledgeBusinessTransfer(true)).toEqual({ ok: true, value: true });
  expect(await workforceScenario.readBusinessTransferExceptions()).toEqual({ ok: true, value: [] });

  await workforceScenario.submitBusinessRequestForApproval('WORKFLOW-202');
  expect(await workforceScenario.authorizeBusinessTransfer()).toEqual({ ok: true, value: true });
  expect(await workforceScenario.decideBusinessApproval()).toMatchObject({ ok: true });
  expect(await workforceScenario.markBusinessTransferFailed()).toEqual({ ok: true, value: true });
});

When('the integration administrator reviews unresolved exchange work', async ({ workforceScenario }) => {
  expect(await workforceScenario.readBusinessTransferExceptions()).toMatchObject({ ok: true });
  expect(await workforceScenario.readBusinessTransferExceptions('without_permission')).toEqual({ ok: false, error: { code: 'forbidden' } });
  expect(await workforceScenario.readBusinessTransferExceptions('unrelated')).toEqual({ ok: true, value: [] });
});

Then('the failed record is distinguishable from completed transfers', async ({ workforceScenario }) => {
  expect(await workforceScenario.readBusinessTransferExceptions()).toMatchObject({
    ok: true, value: [{ ...workforceScenario.currentBusinessTransferTarget, status: 'failed' }],
  });
});

Then('its owner, along with the next review action, is visible', async ({ workforceScenario }) => {
  const exception = await workforceScenario.readBusinessTransferExceptions();
  expect(exception).toEqual({
    ok: true,
    value: [{
      ...workforceScenario.currentBusinessTransferTarget,
      status: 'failed', reportedAt: expect.any(Date), ownerPrincipalId: workforceScenario.businessTransferOwnerId,
      nextAction: 'confirm_recovery_with_recipient',
    }],
  });
  expect(await workforceScenario.readBusinessTransferExceptions('recipient')).toEqual(exception);
  expect(await workforceScenario.approveBusinessTransferRecovery(workforceScenario.currentBusinessTransferTarget)).toEqual({ ok: true, value: true });
  expect(await workforceScenario.readBusinessTransferExceptions()).toMatchObject({
    ok: true, value: [{ nextAction: 'send_approved_recovery' }],
  });
  expect(await workforceScenario.readBusinessTransferExceptions('owner', true)).toMatchObject({
    ok: true, value: [{ nextAction: 'review_transfer_authorization' }],
  });
  expect(await workforceScenario.sendBusinessTransfer()).toMatchObject({ ok: true });
  expect(await workforceScenario.readBusinessTransferExceptions()).toEqual({ ok: true, value: [] });
});

Given('a transfer outcome is uncertain, creating a risk of duplicate work if the action is repeated', async ({ workforceScenario }) => {
  await workforceScenario.setUpAwaitingBusinessDecision();
  expect(await workforceScenario.authorizeBusinessTransfer(45_000)).toEqual({ ok: true, value: true });
  expect(await workforceScenario.decideBusinessApproval()).toMatchObject({ ok: true });
  expect(await workforceScenario.sendBusinessTransfer()).toMatchObject({ ok: true });
  expect(await workforceScenario.acknowledgeBusinessTransfer(true)).toEqual({ ok: true, value: true });
  workforceScenario.exchangeRecords.push(workforceScenario.currentBusinessTransferTarget);

  await workforceScenario.submitBusinessRequestForApproval('WORKFLOW-202');
  expect(await workforceScenario.authorizeBusinessTransfer()).toEqual({ ok: true, value: true });
  expect(await workforceScenario.decideBusinessApproval()).toMatchObject({ ok: true });
  workforceScenario.exchangeRecords.push(workforceScenario.currentBusinessTransferTarget);
});

When("the integration administrator checks the receiver's record before authorizing a retry", async ({ workforceScenario }) => {
  const target = workforceScenario.currentBusinessTransferTarget;
  expect(await workforceScenario.reviewBusinessTransferPriorOutcome(target)).toEqual({
    ok: true, value: { outcome: 'unconfirmed', retryAvailable: false },
  });
  expect(await workforceScenario.approveBusinessTransferRecovery(target)).toEqual({ ok: false, error: { code: 'conflict' } });
  expect(await workforceScenario.markBusinessTransferFailed()).toEqual({ ok: true, value: true });
  expect(await workforceScenario.reviewBusinessTransferPriorOutcome(target, true)).toEqual({ ok: false, error: { code: 'not_found' } });
});

Then('the administrator can distinguish an already completed action from an unreceived record', async ({ workforceScenario }) => {
  const [received, unreceived] = workforceScenario.exchangeRecords;
  expect(await workforceScenario.reviewBusinessTransferPriorOutcome(received)).toEqual({
    ok: true, value: { outcome: 'received', status: 'acknowledged', retryAvailable: false },
  });
  expect(await workforceScenario.reviewBusinessTransferPriorOutcome(unreceived)).toEqual({
    ok: true, value: { outcome: 'unreceived', retryAvailable: false },
  });
});

Then('a retry is available only when policy permits it, after the outcome is confirmed', async ({ workforceScenario }) => {
  const [received, unreceived] = workforceScenario.exchangeRecords;
  expect(await workforceScenario.approveBusinessTransferRecovery(received)).toEqual({ ok: false, error: { code: 'conflict' } });
  expect(await workforceScenario.sendBusinessTransfer(true, false, 0, received.requestId)).toEqual({ ok: false, error: { code: 'conflict' } });
  expect(await workforceScenario.sendBusinessTransfer()).toEqual({ ok: false, error: { code: 'conflict' } });
  expect(await workforceScenario.approveBusinessTransferRecovery(unreceived, true, true)).toEqual({ ok: false, error: { code: 'conflict' } });
  expect(await workforceScenario.approveBusinessTransferRecovery(unreceived)).toEqual({ ok: true, value: true });
  expect(await workforceScenario.reviewBusinessTransferPriorOutcome(unreceived)).toEqual({
    ok: true, value: { outcome: 'unreceived', retryAvailable: true },
  });
  expect(await workforceScenario.reviewBusinessTransferPriorOutcome(unreceived, false, true)).toEqual({
    ok: true, value: { outcome: 'unreceived', retryAvailable: false },
  });
  expect(await workforceScenario.sendBusinessTransfer(true, true)).toEqual({ ok: false, error: { code: 'conflict' } });
  expect(await workforceScenario.sendBusinessTransfer()).toMatchObject({ ok: true });
  expect(await workforceScenario.reviewBusinessTransferPriorOutcome(unreceived)).toEqual({
    ok: true, value: { outcome: 'received', status: 'awaiting_acknowledgement', retryAvailable: false },
  });
});

Given('exchanges are pending acknowledgement or exception review', async ({ workforceScenario }) => {
  await workforceScenario.setUpAwaitingBusinessDecision();
  expect(await workforceScenario.authorizeBusinessTransfer(15_000)).toEqual({ ok: true, value: true });
  expect(await workforceScenario.decideBusinessApproval()).toMatchObject({ ok: true });
  expect(await workforceScenario.sendBusinessTransfer()).toMatchObject({ ok: true });
  expect(await workforceScenario.acknowledgeBusinessTransfer(true)).toEqual({ ok: true, value: true });
  workforceScenario.exchangeRecords.push(workforceScenario.currentBusinessTransferTarget);

  for (const [requestReference, deadline] of [['WORKFLOW-202', 30_000], ['WORKFLOW-203', 45_000]] as const) {
    await workforceScenario.submitBusinessRequestForApproval(requestReference);
    expect(await workforceScenario.authorizeBusinessTransfer(deadline)).toEqual({ ok: true, value: true });
    expect(await workforceScenario.decideBusinessApproval()).toMatchObject({ ok: true });
    expect(await workforceScenario.sendBusinessTransfer()).toMatchObject({ ok: true });
    workforceScenario.exchangeRecords.push(workforceScenario.currentBusinessTransferTarget);
  }

  await workforceScenario.submitBusinessRequestForApproval('WORKFLOW-204');
  expect(await workforceScenario.authorizeBusinessTransfer()).toEqual({ ok: true, value: true });
  expect(await workforceScenario.decideBusinessApproval()).toMatchObject({ ok: true });
  expect(await workforceScenario.markBusinessTransferFailed()).toEqual({ ok: true, value: true });
  workforceScenario.exchangeRecords.push(workforceScenario.currentBusinessTransferTarget);
});

When('the integration administrator reviews exchange status', async ({ workforceScenario }) => {
  expect(await workforceScenario.readBusinessTransferMonitoring(30_000)).toMatchObject({ ok: true });
  expect(await workforceScenario.readBusinessTransferMonitoring(30_000, 'without_permission')).toEqual({ ok: false, error: { code: 'forbidden' } });
  expect(await workforceScenario.readBusinessTransferMonitoring(30_000, 'unrelated')).toEqual({ ok: true, value: [] });
});

Then('overdue exchanges are distinguishable from unresolved exchanges; completed exchanges have a separate status', async ({ workforceScenario }) => {
  const [completed, overdue, pending, failed] = workforceScenario.exchangeRecords;
  const ownerPrincipalId = workforceScenario.businessTransferOwnerId;
  expect(await workforceScenario.readBusinessTransferMonitoring(29_999)).toMatchObject({
    ok: true,
    value: expect.arrayContaining([expect.objectContaining({
      ...overdue, status: 'unresolved', detail: 'awaiting_acknowledgement',
    })]),
  });
  expect(await workforceScenario.readBusinessTransferMonitoring(30_000)).toEqual({
    ok: true,
    value: expect.arrayContaining([
      { ...completed, ownerPrincipalId, status: 'completed', detail: 'acknowledged' },
      { ...overdue, ownerPrincipalId, status: 'overdue', detail: 'awaiting_acknowledgement' },
      { ...pending, ownerPrincipalId, status: 'unresolved', detail: 'awaiting_acknowledgement' },
      { ...failed, ownerPrincipalId, status: 'unresolved', detail: 'failed' },
    ]),
  });
});

Then('the responsible owner can be identified', async ({ workforceScenario }) => {
  const monitoring = await workforceScenario.readBusinessTransferMonitoring(30_000);
  if (!monitoring.ok) throw new Error('Expected exchange monitoring entries');
  expect(monitoring.value).toHaveLength(4);
  expect(monitoring.value.map(entry => entry.ownerPrincipalId)).toEqual(Array(4).fill(workforceScenario.businessTransferOwnerId));
  expect(await workforceScenario.readBusinessTransferMonitoring(30_000, 'recipient')).toEqual(monitoring);
});
