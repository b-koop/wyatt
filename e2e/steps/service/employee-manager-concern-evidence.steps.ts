import { expect } from '@playwright/test';
import type { EmployeeManagerConcernEvidenceReceipt } from '@wyatt/workforce';
import { Given, When, Then } from '../../support/fixtures';

const concern = 'I raised a concern about changes to the scheduling process.';
const message = 'I found a message from Monday asking me to use the previous scheduling process.';
const receipts = new WeakMap<object, EmployeeManagerConcernEvidenceReceipt>();

Given('an employee has an open concern, then later finds a relevant message', async ({ workforceScenario }) => {
  await workforceScenario.prepareOwnEmployeeProfile();
  expect(await workforceScenario.designateEmployeeConcernContact()).toEqual({ ok: true, value: true });
  expect(await workforceScenario.submitEmployeeManagerConcern(concern)).toEqual({ ok: true, value: expect.any(String) });
});

When('the employee provides the message to the case contact', async ({ workforceScenario }) => {
  for (const actor of ['manager', 'other_organization'] as const) {
    expect(await workforceScenario.addEmployeeManagerConcernEvidence(message, actor)).toEqual({
      ok: false, error: { code: 'not_found' },
    });
  }
  const result = await workforceScenario.addEmployeeManagerConcernEvidence(message);
  if (!result.ok) throw new Error('Expected the follow-up evidence to be accepted');
  receipts.set(workforceScenario, result.value);
});

Then('the message is added to the case material for consideration', async ({ workforceScenario }) => {
  const receipt = receipts.get(workforceScenario);
  if (!receipt) throw new Error('Expected a receipt for follow-up evidence');
  expect(await workforceScenario.readEmployeeManagerConcernForTriage()).toEqual({
    ok: true, value: expect.objectContaining({
      concernId: receipt.concernId, concernText: concern, evidence: [{ evidenceId: receipt.evidenceId, message }],
    }),
  });
  expect(await workforceScenario.readEmployeeManagerConcernForTriage('manager')).toEqual({
    ok: false, error: { code: 'not_found' },
  });
});

Then('the employee can identify that additional material was received', async ({ workforceScenario }) => {
  const receipt = receipts.get(workforceScenario);
  const concernReceipt = await workforceScenario.readOwnEmployeeManagerConcern();
  expect(concernReceipt.ok).toBe(true);
  if (!concernReceipt.ok) throw new Error('Expected the original concern receipt');
  expect(receipt).toEqual({
    concernId: concernReceipt.value.concernId, evidenceId: expect.any(String), receivedAt: expect.any(Date),
  });
});
