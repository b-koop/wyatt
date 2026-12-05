import { expect } from '@playwright/test';
import { ROUTINE_POLICY_QUESTION_AREA } from '@wyatt/workflow';
import { Given, When, Then } from '../../support/fixtures';

const answer = 'The travel policy is available in the employee handbook under Business Travel.';
const businessArea = 'Travel Policy Administration';
const contact = 'Travel Policy service inbox';
const questions = new WeakMap<object, { answeredId: string; handedOffId: string }>();

Given('an authorized handler has received a routine policy question', async ({ workforceScenario }) => {
  await workforceScenario.setUpBusinessRequestRoute();
  await workforceScenario.configureBusinessRequestRoute(ROUTINE_POLICY_QUESTION_AREA, 'People Operations service inbox');
  await workforceScenario.configureBusinessRequestRoute(businessArea, contact);
  const answered = await workforceScenario.submitBusinessRequest({
    requestReference: 'POLICY-201', businessArea: ROUTINE_POLICY_QUESTION_AREA, description: 'Where is the travel policy?',
  });
  const handedOff = await workforceScenario.submitBusinessRequest({
    requestReference: 'POLICY-202', businessArea: ROUTINE_POLICY_QUESTION_AREA, description: 'Who maintains the travel policy?',
  });
  if (!answered.ok || !handedOff.ok) throw new Error('Expected two routine policy questions');
  expect(await workforceScenario.readRoutinePolicyQuestionForTriage()).toMatchObject({ ok: true, value: { id: handedOff.value } });
  questions.set(workforceScenario, { answeredId: answered.value, handedOffId: handedOff.value });
});

When('the handler sends an answer or routes the question to an appropriate contact', async ({ workforceScenario }) => {
  const ids = questions.get(workforceScenario);
  if (!ids) throw new Error('Expected two routine policy questions');
  const answerInput = { requestId: ids.answeredId, kind: 'answer', answer } as const;
  const handoffInput = { requestId: ids.handedOffId, kind: 'handoff', businessArea } as const;
  expect(await workforceScenario.resolveRoutinePolicyQuestion(answerInput, false)).toEqual({
    ok: false, error: { code: 'forbidden' },
  });
  expect(await workforceScenario.resolveRoutinePolicyQuestion({ ...handoffInput, businessArea: 'Unconfigured destination' })).toEqual({
    ok: false, error: { code: 'conflict' },
  });
  for (const requestId of [ids.answeredId, ids.handedOffId]) {
    expect(await workforceScenario.readBusinessRequest(true, false, requestId)).toMatchObject({
      ok: true, value: { status: 'received' },
    });
  }
  expect(await workforceScenario.resolveRoutinePolicyQuestion(answerInput)).toEqual({ ok: true, value: true });
  expect(await workforceScenario.resolveRoutinePolicyQuestion(handoffInput)).toEqual({ ok: true, value: true });
});

Then('the employee receives the answer or the next contact point', async ({ workforceScenario }) => {
  const ids = questions.get(workforceScenario);
  if (!ids) throw new Error('Expected two routine policy questions');
  expect(await workforceScenario.readBusinessRequest(true, false, ids.answeredId)).toMatchObject({
    ok: true, value: { policyResolution: { kind: 'answer', answer, completedAt: expect.any(Date) } },
  });
  expect(await workforceScenario.readBusinessRequest(true, false, ids.handedOffId)).toMatchObject({
    ok: true, value: { nextStepOwner: contact, policyResolution: { kind: 'handoff', businessArea, contact, completedAt: expect.any(Date) } },
  });
  expect(await workforceScenario.readRoutinePolicyQuestionForTriage()).toMatchObject({
    ok: true, value: { id: ids.handedOffId, nextStepOwner: contact },
  });
  expect(await workforceScenario.readBusinessRequest(false, false, ids.answeredId)).toEqual({
    ok: false, error: { code: 'not_found' },
  });
});

Then('the request is marked complete only when the response or handoff is recorded', async ({ workforceScenario }) => {
  const ids = questions.get(workforceScenario);
  if (!ids) throw new Error('Expected two routine policy questions');
  for (const requestId of [ids.answeredId, ids.handedOffId]) {
    expect(await workforceScenario.readBusinessRequest(true, false, requestId)).toMatchObject({
      ok: true, value: { status: 'completed', policyResolution: { completedAt: expect.any(Date) } },
    });
  }
  expect(await workforceScenario.resolveRoutinePolicyQuestion({ requestId: ids.answeredId, kind: 'handoff', businessArea })).toEqual({
    ok: false, error: { code: 'conflict' },
  });
});
