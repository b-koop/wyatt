import { expect } from '@playwright/test';
import { Given, When, Then } from '../../support/fixtures';

Given('a requester needs 12 safety glasses for the North Plant work site', async ({ procurementScenario }) => {
  await procurementScenario.setUpRequester();
});

When('the requester submits the item, quantity, need date, and business reason', async ({ procurementScenario }) => {
  await procurementScenario.submitRequest();
});

Then('the request is recorded for review with the requested delivery date and purpose', async ({ procurementScenario }) => {
  expect(procurementScenario.recordedRequest).toMatchObject({
    ok: true,
    value: {
      ...procurementScenario.request,
      status: 'pending_review',
    },
  });
});
