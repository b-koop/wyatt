import { expect } from '@playwright/test';
import { Given, When, Then } from '../../support/fixtures';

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
