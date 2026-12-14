import { expect } from '@playwright/test';
import { ROUTINE_POLICY_QUESTION_AREA } from '@wyatt/workflow';
import { Given, When, Then } from '../../support/fixtures';

const question = {
  requestReference: 'POLICY-101',
  businessArea: ROUTINE_POLICY_QUESTION_AREA,
  description: 'Where can I find the workplace travel policy?',
  supportingInformation: 'I am planning travel between the two offices.',
};
const responseContact = 'People Operations service inbox';

Given('an employee needs clarification about a workplace policy', async ({ workforceScenario }) => {
  await workforceScenario.setUpBusinessRequestRoute();
  await workforceScenario.configureBusinessRequestRoute(ROUTINE_POLICY_QUESTION_AREA, responseContact);
});

When('the employee sends a question through an available service contact', async ({ workforceScenario }) => {
  expect(await workforceScenario.submitBusinessRequest({ ...question, businessArea: 'Unavailable contact' })).toEqual({
    ok: false, error: { code: 'conflict' },
  });
  expect(await workforceScenario.submitBusinessRequest()).toMatchObject({ ok: true });
  expect(await workforceScenario.readRoutinePolicyQuestionForTriage()).toEqual({ ok: false, error: { code: 'not_found' } });
  expect(await workforceScenario.submitBusinessRequest(question)).toEqual({ ok: true, value: expect.any(String) });
});

Then('the request is available for triage', async ({ workforceScenario }) => {
  expect(await workforceScenario.readRoutinePolicyQuestionForTriage('unauthorized')).toEqual({
    ok: false, error: { code: 'forbidden' },
  });
  expect(await workforceScenario.readRoutinePolicyQuestionForTriage('other_organization')).toEqual({
    ok: false, error: { code: 'not_found' },
  });
  expect(await workforceScenario.readRoutinePolicyQuestionForTriage()).toEqual({
    ok: true, value: {
      id: expect.any(String), requestReference: question.requestReference, description: question.description,
      nextStepOwner: responseContact, receivedAt: expect.any(Date),
    },
  });
});

Then('the employee can see where to expect a response', async ({ workforceScenario }) => {
  expect(await workforceScenario.readBusinessRequest(false)).toEqual({ ok: false, error: { code: 'not_found' } });
  expect(await workforceScenario.readBusinessRequest()).toMatchObject({
    ok: true, value: { ...question, status: 'received', nextStepOwner: responseContact },
  });
});
