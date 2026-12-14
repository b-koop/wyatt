import { randomUUID } from 'node:crypto';
import { expect } from '@playwright/test';
import { Given, When, Then } from '../../support/fixtures';

const text = 'I need help with sensitive conduct during a workplace meeting.';
const referrals = new WeakMap<object, { concernId: string; replacementId: string }>();

Given('an assigned handler identifies a personal or reporting-line conflict', async ({ workforceScenario }) => {
  await workforceScenario.prepareOwnEmployeeProfile();
  const replacementId = randomUUID();
  for (const id of [workforceScenario.employeeConcernContact.principalId, replacementId, workforceScenario.employeeProfileDetails.managerId]) {
    expect(await workforceScenario.designateEmployeeConcernContact(id)).toEqual({ ok: true, value: true });
  }
  const concern = await workforceScenario.submitEmployeeManagerConcern(text);
  if (!concern.ok) throw new Error('Expected the recorded employee concern');
  referrals.set(workforceScenario, { concernId: concern.value, replacementId });
  expect(await workforceScenario.readEmployeeManagerConcernForTriage()).toMatchObject({ ok: true, value: { concernText: text } });
});

When('the handler discloses the conflict', async ({ workforceScenario }) => {
  const referral = referrals.get(workforceScenario);
  if (!referral) throw new Error('Expected the recorded employee concern');
  const { workforce, assessor } = workforceScenario.employeeRelationsActors();
  const handler = { ...assessor, principal: { ...assessor.principal, permissions: ['workforce.employee_manager_concern.triage'] } };
  expect(await workforce.discloseEmployeeConcernConflict(handler, {
    concernId: referral.concernId, kind: 'reporting_line',
  })).toEqual({ ok: true, value: true });
  expect(await workforceScenario.readEmployeeManagerConcernForTriage()).toEqual({ ok: false, error: { code: 'not_found' } });
  expect(await workforce.acknowledgeEmployeeManagerConcern(handler, { concernId: referral.concernId })).toEqual({
    ok: false, error: { code: 'not_found' },
  });
});

Then('the case is referred for assignment to an impartial handler', async ({ workforceScenario }) => {
  const referral = referrals.get(workforceScenario);
  if (!referral) throw new Error('Expected a conflict referral');
  const { workforce, employee, assessor } = workforceScenario.employeeRelationsActors();
  const authority = {
    ...assessor, principal: {
      ...assessor.principal, id: randomUUID() as typeof assessor.principal.id,
      permissions: ['workforce.employee_manager_concern.reassign'],
    },
  };
  expect(await workforce.listEmployeeConcernConflictReferrals(assessor, {})).toEqual({
    ok: false, error: { code: 'forbidden' },
  });
  expect(await workforce.listEmployeeConcernConflictReferrals(authority, {})).toEqual({
    ok: true, value: [{
      concernId: referral.concernId, handlerPrincipalId: assessor.principal.id, kind: 'reporting_line', disclosedAt: employee.now,
    }],
  });
  const input = { concernId: referral.concernId, contactPrincipalId: referral.replacementId };
  expect(await workforce.reassignEmployeeConcern({
    ...authority, principal: { ...authority.principal, id: assessor.principal.id },
  }, input)).toEqual({ ok: false, error: { code: 'conflict' } });
  expect(await workforce.reassignEmployeeConcern(authority, { ...input, contactPrincipalId: workforceScenario.employeeProfileDetails.managerId }))
    .toEqual({ ok: false, error: { code: 'conflict' } });
  expect(await workforce.reassignEmployeeConcern(authority, input)).toEqual({ ok: true, value: true });
  expect(await workforce.listEmployeeConcernConflictReferrals(authority, {})).toEqual({ ok: true, value: [] });
});

Then('the conflicted handler does not decide the case', async ({ workforceScenario }) => {
  const referral = referrals.get(workforceScenario);
  if (!referral) throw new Error('Expected the reassigned concern');
  const { workforce, employee } = workforceScenario.employeeRelationsActors();
  const replacement = {
    ...employee, principal: {
      ...employee.principal,
      id: referral.replacementId as typeof employee.principal.id,
      permissions: ['workforce.employee_manager_concern.triage'],
    },
  };
  expect(await workforceScenario.readEmployeeManagerConcernForTriage()).toEqual({ ok: false, error: { code: 'not_found' } });
  expect(await workforce.getEmployeeManagerConcernForTriage(replacement, { concernId: referral.concernId })).toMatchObject({
    ok: true, value: { concernText: text },
  });
  expect(await workforce.getOwnEmployeeManagerConcern(employee, { concernId: referral.concernId })).toMatchObject({
    ok: true, value: { contactPrincipalId: referral.replacementId },
  });
});
