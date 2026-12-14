import { expect } from '@playwright/test';
import { Given, When, Then } from '../../support/fixtures';

const chargeReference = 'EEOC-charge-1';
const lawsuitReference = 'Related-lawsuit-1';
const concerns = new WeakMap<object, string>();

Given('a workplace case record is relevant to a filed Title VII charge', async ({ workforceScenario }) => {
  await workforceScenario.prepareOwnEmployeeProfile();
  expect(await workforceScenario.designateEmployeeConcernContact()).toEqual({ ok: true, value: true });
  const concern = await workforceScenario.submitEmployeeManagerConcern('My shifts changed after I reported unequal treatment.');
  if (!concern.ok) throw new Error('Expected a recorded concern');
  expect(await workforceScenario.addEmployeeManagerConcernEvidence('The published rota shows the changes.')).toMatchObject({ ok: true });
  concerns.set(workforceScenario, concern.value);
});

When('the employer identifies the charge, including its relevance to the record', async ({ workforceScenario }) => {
  const concernId = concerns.get(workforceScenario);
  if (!concernId) throw new Error('Expected a recorded concern');
  const { workforce, assessor } = workforceScenario.employeeRelationsActors();
  const input = { concernId, chargeReference, lawsuitReference, relevance: 'The charge concerns the same scheduling changes.' };
  expect(await workforce.preserveEmployeeConcernForCharge(assessor, input)).toEqual({ ok: false, error: { code: 'forbidden' } });
  expect(await workforce.preserveEmployeeConcernForCharge({
    ...assessor, principal: { ...assessor.principal, permissions: ['workforce.employee_manager_concern.hold.place'] },
  }, input)).toEqual({ ok: true, value: true });
});

Then('relevant records are preserved through final disposition of the charge or related lawsuit', async ({ workforceScenario }) => {
  const concernId = concerns.get(workforceScenario);
  if (!concernId) throw new Error('Expected a preserved concern');
  await expect(workforceScenario.deleteConcernEvidenceForRetentionTest(concernId)).rejects.toMatchObject({
    code: '23514', constraint: 'employee_concern_charge_hold',
  });
  const { workforce, assessor } = workforceScenario.employeeRelationsActors();
  const handler = { ...assessor, principal: { ...assessor.principal, permissions: ['workforce.employee_manager_concern.hold.dispose'] } };
  expect(await workforce.recordEmployeeConcernChargeDisposition(handler, {
    concernId, chargeReference, proceeding: 'charge', dispositionReference: 'Final-charge-disposition-1',
  })).toEqual({ ok: true, value: true });
});

Then('routine deletion does not remove those records during the preservation period', async ({ workforceScenario }) => {
  const concernId = concerns.get(workforceScenario);
  if (!concernId) throw new Error('Expected a preserved concern');
  await expect(workforceScenario.deleteConcernEvidenceForRetentionTest(concernId)).rejects.toMatchObject({
    code: '23514', constraint: 'employee_concern_charge_hold',
  });
  expect(await workforceScenario.readEmployeeManagerConcernForTriage()).toMatchObject({
    ok: true, value: { evidence: [{ message: 'The published rota shows the changes.' }] },
  });
  const { workforce, assessor } = workforceScenario.employeeRelationsActors();
  const handler = { ...assessor, principal: { ...assessor.principal, permissions: ['workforce.employee_manager_concern.hold.dispose'] } };
  expect(await workforce.recordEmployeeConcernChargeDisposition(handler, {
    concernId, chargeReference, proceeding: 'lawsuit', dispositionReference: 'Final-lawsuit-disposition-1',
  })).toEqual({ ok: true, value: true });
  await expect(workforceScenario.deleteConcernEvidenceForRetentionTest(concernId)).resolves.toBe(1);
});
