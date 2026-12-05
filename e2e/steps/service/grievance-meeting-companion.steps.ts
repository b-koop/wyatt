import { randomUUID } from 'node:crypto';
import { expect } from '@playwright/test';
import { Given, When, Then } from '../../support/fixtures';

const policyReference = 'GB grievance policy, right to be accompanied';
const companionName = 'Morgan Ellis';
const response = 'Morgan Ellis may accompany you as your workplace colleague at this grievance meeting.';
const invitations = new WeakMap<object, { meetingId: string; startsAt: Date }>();

Given('an employee has been invited to a grievance meeting in Great Britain', async ({ workforceScenario }) => {
  await workforceScenario.prepareOwnEmployeeProfile();
  expect(await workforceScenario.designateEmployeeConcernContact()).toEqual({ ok: true, value: true });
  const grievance = await workforceScenario.submitEmployeeGrievance('I would like my grievance reviewed.');
  if (!grievance.ok) throw new Error('Expected a recorded grievance');
  const { workforce, assessor } = workforceScenario.employeeRelationsActors();
  const startsAt = new Date(assessor.now.getTime() + 86_400_000);
  const invitation = await workforce.inviteToGrievanceMeeting(assessor, {
    grievanceId: grievance.value, jurisdiction: 'GB', startsAt, policyReference,
  });
  if (!invitation.ok) throw new Error('Expected a grievance meeting invitation');
  invitations.set(workforceScenario, { meetingId: invitation.value, startsAt });
});

When('the employee asks to bring a workplace companion', async ({ workforceScenario }) => {
  const invitation = invitations.get(workforceScenario);
  if (!invitation) throw new Error('Expected a grievance meeting invitation');
  const { workforce, employee, assessor } = workforceScenario.employeeRelationsActors();
  const input = { meetingId: invitation.meetingId, companionName };
  expect(await workforce.requestGrievanceMeetingCompanion(assessor, input)).toEqual({
    ok: false, error: { code: 'not_found' },
  });
  expect(await workforce.requestGrievanceMeetingCompanion(employee, input)).toEqual({ ok: true, value: true });
});

Then('the request is recorded for consideration under the applicable right, subject to policy', async ({ workforceScenario }) => {
  const invitation = invitations.get(workforceScenario);
  if (!invitation) throw new Error('Expected a grievance meeting invitation');
  const { workforce, assessor } = workforceScenario.employeeRelationsActors();
  expect(await workforce.getGrievanceMeetingCompanion(assessor, { meetingId: invitation.meetingId })).toEqual({
    ok: true, value: {
      policyReference, companionName, startsAt: invitation.startsAt,
      requestedAt: expect.any(Date), decision: null, response: null, respondedAt: null,
    },
  });
  expect(await workforce.getGrievanceMeetingCompanion({
    ...assessor, organizationId: randomUUID() as typeof assessor.organizationId,
  }, { meetingId: invitation.meetingId })).toEqual({ ok: false, error: { code: 'not_found' } });
});

Then('the employee receives a clear response before the meeting', async ({ workforceScenario }) => {
  const invitation = invitations.get(workforceScenario);
  if (!invitation) throw new Error('Expected a grievance meeting invitation');
  const { workforce, employee, assessor } = workforceScenario.employeeRelationsActors();
  const input = { meetingId: invitation.meetingId, decision: 'approved', response } as const;
  expect(await workforce.respondToGrievanceMeetingCompanion({ ...assessor, now: invitation.startsAt }, input)).toEqual({
    ok: false, error: { code: 'not_found' },
  });
  expect(await workforce.respondToGrievanceMeetingCompanion(assessor, input)).toEqual({ ok: true, value: true });
  const result = await workforce.getGrievanceMeetingCompanion(employee, { meetingId: invitation.meetingId });
  expect(result).toEqual({
    ok: true, value: expect.objectContaining({ decision: 'approved', response, respondedAt: expect.any(Date) }),
  });
  if (!result.ok || !result.value.respondedAt) throw new Error('Expected a dated response');
  expect(result.value.respondedAt.getTime()).toBeLessThan(invitation.startsAt.getTime());
});
