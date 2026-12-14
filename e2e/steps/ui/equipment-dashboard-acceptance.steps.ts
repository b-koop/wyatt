import { randomUUID } from 'node:crypto';
import { expect } from '@playwright/test';
import type { ExecutionContext } from '@wyatt/kernel';
import { migrateModule } from '@wyatt/db/migrate';
import { procurementMigrations } from '@wyatt/procurement/migrations';
import { Given, When, Then } from '../../support/fixtures';

type EquipmentRequestState = {
  requestId: string;
};

const states = new WeakMap<object, EquipmentRequestState>();

function requireState(fixture: object): EquipmentRequestState {
  const state = states.get(fixture);
  if (!state) throw new Error('Given steps must assign an equipment request before opening its dashboard details');
  return state;
}

function withPermissions(context: ExecutionContext, ...permissions: string[]): ExecutionContext {
  return {
    ...context,
    principal: {
      ...context.principal,
      permissions: [...new Set([...context.principal.permissions, ...permissions])],
    },
  };
}

Given('I am signed in as a scoped equipment reviewer in {string}', async ({
  authScenario, dashboardAcceptanceScenario, page,
}, workspaceName: string) => {
  const url = await dashboardAcceptanceScenario.signIn(page, authScenario, 'equipment-reviewer');
  await expect(page.getByRole('heading', { name: 'My dashboard', exact: true })).toBeVisible();
  expect(page.url()).toBe(url);
  expect(new URL(url).pathname).toBe('/dashboard');
  expect(workspaceName).toBe('Harbor Works');
});

Given('an equipment request for two laptops is assigned to me for approval', async ({ dashboardAcceptanceScenario }) => {
  const { wyatt, owner, actor } = dashboardAcceptanceScenario;
  if (!wyatt || !owner || !actor) throw new Error('The signed-in equipment reviewer workspace is not provisioned');
  const migrationsUrl = process.env.DATABASE_OWNER_URL;
  if (!migrationsUrl) throw new Error('DATABASE_OWNER_URL is required for equipment dashboard acceptance');
  await migrateModule(migrationsUrl, 'procurement', procurementMigrations);

  const created = await wyatt.modules.procurement.submitBusinessNeedRequest(withPermissions(owner, 'procurement.request.create'), {
    item: 'laptops',
    quantity: 2,
    workSite: 'Harbor office',
    requestingTeam: 'Design',
    requestedDeliveryDate: '2027-04-30',
    purpose: 'Replace shared design workstations',
  });
  if (!created.ok) throw new Error(`Expected the equipment request to be submitted (${created.error.code})`);
  const assigned = await wyatt.modules.procurement.assignBusinessNeedRequest(withPermissions(owner, 'procurement.request.assign'), {
    requestId: created.value.id,
    approverPrincipalId: actor.principal.id,
  });
  if (!assigned.ok) throw new Error(`Expected the laptop request to be assigned (${assigned.error.code})`);
  states.set(dashboardAcceptanceScenario, { requestId: created.value.id });
});

Given('a separate equipment request is awaiting approval in another workspace', async ({ dashboardAcceptanceScenario }) => {
  const { wyatt, owner, actor } = dashboardAcceptanceScenario;
  if (!wyatt || !owner || !actor) throw new Error('The signed-in equipment reviewer workspace is not provisioned');
  const state = requireState(dashboardAcceptanceScenario);
  const otherWorkspaceContext = withPermissions(
    await dashboardAcceptanceScenario.createWorkspace(`Equipment Isolation ${randomUUID().slice(0, 8)}`),
    'procurement.request.create', 'procurement.request.assign',
  );
  const created = await wyatt.modules.procurement.submitBusinessNeedRequest(otherWorkspaceContext, {
    item: 'restricted projectors',
    quantity: 1,
    workSite: 'Other workspace office',
    requestingTeam: 'Confidential Projects',
    requestedDeliveryDate: '2027-04-30',
    purpose: 'Equip a restricted project room',
  });
  if (!created.ok) throw new Error(`Expected the other workspace request to be submitted (${created.error.code})`);
  const assigned = await wyatt.modules.procurement.assignBusinessNeedRequest(otherWorkspaceContext, {
    requestId: created.value.id,
    approverPrincipalId: actor.principal.id,
  });
  if (!assigned.ok) throw new Error(`Expected the other workspace request to be assigned (${assigned.error.code})`);
});

When('I open my equipment reviewer dashboard', async ({ dashboardAcceptanceScenario, page }) => {
  await dashboardAcceptanceScenario.open(page);
});

Then('my equipment approval queue shows the assigned laptop request as awaiting approval', async ({ page }) => {
  const queue = page.getByRole('region', { name: 'Equipment approval queue' });
  const request = queue.getByRole('listitem').filter({ hasText: '2 × laptops' });
  await expect(request).toContainText('Awaiting approval');
});

Then("the other workspace's request is absent from my equipment approval queue", async ({ page }) => {
  const queue = page.getByRole('region', { name: 'Equipment approval queue' });
  await expect(queue).not.toContainText('restricted projectors');
  await expect(queue).not.toContainText('Confidential Projects');
});

When('I open the assigned laptop request', async ({ dashboardAcceptanceScenario, page }) => {
  const state = requireState(dashboardAcceptanceScenario);
  await page.getByRole('region', { name: 'Equipment approval queue' }).getByRole('link', { name: '2 × laptops' }).click();
  await expect(page).toHaveURL(new RegExp(`[?&]equipment=${state.requestId}(?:&|#|$)`));
});

Then('I see the laptop request equipment, requesting team, and pending decision', async ({ page }) => {
  const details = page.getByRole('region', { name: 'Equipment request details' });
  await expect(details).toContainText('2 × laptops');
  await expect(details).toContainText('Requesting team: Design');
  await expect(details).toContainText('Decision pending');
});
