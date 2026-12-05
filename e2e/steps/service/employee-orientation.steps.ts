import { randomUUID } from 'node:crypto';
import { expect } from '@playwright/test';
import type { ExecutionContext } from '@wyatt/kernel';
import type { WorkforceScenario } from '../../support/workforce-scenario';
import { Given, When, Then } from '../../support/fixtures';

const activities = [
  { learningReference: 'workforce-operations-intake', purpose: 'Practice the intake workflow for workforce requests.', dueDate: '2027-01-15' },
  { learningReference: 'workforce-operations-handoffs', purpose: 'Review handoffs for workforce operations.', dueDate: '2027-01-22' },
];
type Fixture = Awaited<ReturnType<WorkforceScenario['prepareEmployeeOrientationAccounts']>>;
const orientations = new WeakMap<WorkforceScenario, Fixture>();

function orientationFor(scenario: WorkforceScenario) {
  const orientation = orientations.get(scenario);
  if (!orientation) throw new Error('Expected linked employee orientation accounts');
  return orientation;
}

Given("the employee's role or work context is known", async ({ workforceScenario }) => {
  const accounts = await workforceScenario.prepareEmployeeOrientationAccounts();
  await workforceScenario.reviewOwnEmployeeProfile();
  expect(workforceScenario.employeeOwnProfileResult).toMatchObject({
    ok: true, value: { role: workforceScenario.employeeProfileDetails.role },
  });
  orientations.set(workforceScenario, accounts);
});

When('the administrator assigns the relevant orientation activities', async ({ workforceScenario }) => {
  const { talent, employee, administrator } = orientationFor(workforceScenario);
  const assigner = { ...administrator, principal: { ...administrator.principal, permissions: ['talent.learning.assignment.create'] } };
  for (const activity of activities) {
    const input = { ...activity, workerPrincipalId: employee.principal.id };
    expect(await talent.assignDevelopmentLearning(employee, input)).toEqual({ ok: false, error: { code: 'forbidden' } });
    expect(await talent.assignDevelopmentLearning(assigner, input)).toMatchObject({
      ok: true, value: { ...input, assignedByPrincipalId: administrator.principal.id },
    });
  }
});

Then('the employee can identify the activities, their owner, or any stated completion timing', async ({ workforceScenario }) => {
  const { talent, employee, administrator } = orientationFor(workforceScenario);
  const reader = { ...employee, principal: { ...employee.principal, permissions: ['talent.learning.assignment.read.own'] } };
  const result = await talent.getOwnDevelopmentLearningAssignments(reader, {});
  if (!result.ok) throw new Error('Expected the employee orientation assignments');
  expect(result.value).toHaveLength(activities.length);
  expect(result.value).toEqual(expect.arrayContaining(activities.map(activity => expect.objectContaining({
    ...activity, workerPrincipalId: employee.principal.id, assignedByPrincipalId: administrator.principal.id,
  }))));
  expect(await talent.getOwnDevelopmentLearningAssignments({
    ...reader, principal: { ...reader.principal, id: administrator.principal.id },
  }, {})).toEqual({ ok: true, value: [] });
  expect(await talent.getOwnDevelopmentLearningAssignments({
    ...reader, organizationId: randomUUID() as ExecutionContext['organizationId'],
  }, {})).toEqual({ ok: true, value: [] });
});
