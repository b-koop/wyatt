import { randomUUID } from 'node:crypto';
import { expect } from '@playwright/test';
import type { ExecutionContext } from '@wyatt/kernel';
import type { WorkforceScenario } from '../../support/workforce-scenario';
import { Given, When, Then } from '../../support/fixtures';

type Accounts = Awaited<ReturnType<WorkforceScenario['prepareStaffingReportAccounts']>>;
const accounts = new WeakMap<WorkforceScenario, Accounts & { analyst: ExecutionContext }>();
const reports = new WeakMap<WorkforceScenario, Awaited<ReturnType<Accounts['workforce']['prepareStaffingReport']>>>();
const purpose = 'staffing_inventory' as const;

function reportAccounts(scenario: WorkforceScenario) {
  const fixture = accounts.get(scenario);
  if (!fixture) throw new Error('Expected staffing report accounts and source records');
  return fixture;
}

Given('a people analyst prepares a workforce report for a defined staffing question', async ({ workforceScenario }) => {
  const fixture = await workforceScenario.prepareStaffingReportAccounts();
  const { workforce, administrator } = fixture;
  const owner = {
    ...administrator, principal: { ...administrator.principal, permissions: ['workforce.organization_structure.create'] },
  };
  expect(await workforce.establishOrganizationStructure(owner, {
    organizationUnit: { name: 'People Operations', updateOwnerName: 'Workforce Planning' },
    position: { name: 'Service coordinator', updateOwnerName: 'Workforce Planning' },
  })).toMatchObject({ ok: true });
  const analyst = {
    ...administrator, principal: { ...administrator.principal, permissions: ['workforce.staffing_report.prepare'] },
  };
  accounts.set(workforceScenario, { ...fixture, analyst });
});

When('the analyst selects measures for that report', async ({ workforceScenario }) => {
  const { workforce, employee, analyst } = reportAccounts(workforceScenario);
  const input = { purpose, measures: ['employee_profile_count', 'individual_pay', 'recorded_position_count', 'recorded_position_count'] };
  expect(await workforce.prepareStaffingReport(employee, input)).toEqual({ ok: false, error: { code: 'forbidden' } });
  reports.set(workforceScenario, await workforce.prepareStaffingReport(analyst, input));
});

Then('the report identifies its purpose. It excludes measures unnecessary for that purpose', async ({ workforceScenario }) => {
  const { workforce, analyst } = reportAccounts(workforceScenario);
  const description = 'Compare the number of employee profiles and recorded positions for staffing planning.';
  expect(reports.get(workforceScenario)).toEqual({
    ok: true, value: { purpose, purposeDescription: description, measures: [
      { measure: 'employee_profile_count', count: 1 },
      { measure: 'recorded_position_count', count: 1 },
    ] },
  });
  expect(await workforce.prepareStaffingReport(analyst, { purpose, measures: ['individual_pay'] }))
    .toEqual({ ok: false, error: { code: 'invalid_input' } });
  expect(await workforce.prepareStaffingReport({
    ...analyst, organizationId: randomUUID() as ExecutionContext['organizationId'],
  }, { purpose, measures: ['employee_profile_count'] })).toEqual({
    ok: true, value: { purpose, purposeDescription: description, measures: [{ measure: 'employee_profile_count', count: 0 }] },
  });
});

const smallGroup = { group: 'Special projects', count: 2 };
const visibleGroups = [{ group: 'Customer operations', count: 15 }, { group: 'Facilities', count: 5 }];
const sharingDrafts = new WeakMap<WorkforceScenario, Awaited<ReturnType<Accounts['workforce']['prepareWorkforceTableForSharing']>>>();

Given('a workforce table contains a small cell that could reveal information about a worker', async ({ workforceScenario }) => {
  const fixture = await workforceScenario.prepareStaffingReportAccounts();
  const { administrator } = fixture;
  const analyst = {
    ...administrator, principal: { ...administrator.principal, permissions: ['workforce.report.sharing.prepare'] },
  };
  accounts.set(workforceScenario, { ...fixture, analyst });
});

When('the analyst prepares the table for sharing', async ({ workforceScenario }) => {
  const { workforce, employee, analyst } = reportAccounts(workforceScenario);
  const input = { groups: [smallGroup, ...visibleGroups] };
  expect(await workforce.prepareWorkforceTableForSharing(employee, input)).toEqual({ ok: false, error: { code: 'forbidden' } });
  expect(await workforce.prepareWorkforceTableForSharing(analyst, { ...input, minimumGroupSize: 2 }))
    .toEqual({ ok: false, error: { code: 'invalid_input' } });
  sharingDrafts.set(workforceScenario, await workforce.prepareWorkforceTableForSharing(analyst, input));
});

Then('the result is suppressed, combined, or otherwise protected before release', async ({ workforceScenario }) => {
  expect(sharingDrafts.get(workforceScenario)).toEqual({
    ok: true, value: {
      status: 'requires_disclosure_review', minimumGroupSize: 5, groups: visibleGroups, total: null, smallGroupsSuppressed: true,
    },
  });
});

Then('the analyst does not treat aggregation alone as proof that privacy risk is removed', async ({ workforceScenario }) => {
  const { workforce, analyst } = reportAccounts(workforceScenario);
  expect(await workforce.prepareWorkforceTableForSharing(analyst, { groups: visibleGroups })).toEqual({
    ok: true, value: {
      status: 'requires_disclosure_review', minimumGroupSize: 5, groups: visibleGroups, total: 20, smallGroupsSuppressed: false,
    },
  });
});
