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

const occupationReports = new WeakMap<WorkforceScenario, Awaited<ReturnType<Accounts['workforce']['prepareOccupationStaffingReport']>>>();

Given('a report contains a worker record that the responsible record owner has confirmed is inaccurate', async ({ workforceScenario }) => {
  const fixture = await workforceScenario.prepareStaffingReportAccounts();
  const { workforce, administrator, employee } = fixture;
  const analyst = {
    ...administrator, principal: { ...administrator.principal, permissions: ['workforce.staffing_report.prepare'] },
  };
  expect(await workforce.prepareOccupationStaffingReport(employee, {})).toEqual({ ok: false, error: { code: 'forbidden' } });
  expect(await workforce.prepareOccupationStaffingReport(analyst, {})).toMatchObject({
    ok: true, value: { measures: [{ occupation: workforceScenario.employeeProfileDetails.occupation, employeeProfileCount: 1 }] },
  });
  await workforceScenario.submitOwnProfileCorrectionRequest();
  expect(workforceScenario.ownProfileCorrectionRequestResult).toMatchObject({ ok: true, value: { status: 'pending' } });
  await workforceScenario.approveOwnProfileCorrectionRequest('The record owner verified the occupation against the approved employment details.');
  expect(workforceScenario.employeeCorrectionOutcomeResult).toMatchObject({ ok: true, value: { status: 'corrected' } });
  accounts.set(workforceScenario, {
    ...fixture, analyst: { ...analyst, now: new Date(analyst.now.getTime() + 1000) },
  });
});

When('the analyst refreshes the report after the correction', async ({ workforceScenario }) => {
  const { workforce, analyst } = reportAccounts(workforceScenario);
  occupationReports.set(workforceScenario, await workforce.prepareOccupationStaffingReport(analyst, {}));
});

Then('the report reflects the corrected source information', async ({ workforceScenario }) => {
  expect(occupationReports.get(workforceScenario)).toMatchObject({
    ok: true, value: { measures: [
      { occupation: workforceScenario.employeeCorrectionRequestDetails.proposedValue, employeeProfileCount: 1 },
    ] },
  });
});

Then('the report owner can identify the period alongside its source', async ({ workforceScenario }) => {
  const { workforce, analyst } = reportAccounts(workforceScenario);
  expect(occupationReports.get(workforceScenario)).toMatchObject({
    ok: true, value: { period: { kind: 'snapshot', asOf: analyst.now }, source: 'employee_profiles' },
  });
  expect(await workforce.prepareOccupationStaffingReport({
    ...analyst, organizationId: randomUUID() as ExecutionContext['organizationId'],
  }, {})).toMatchObject({ ok: true, value: { measures: [] } });
});

type TurnoverInput = Parameters<Accounts['workforce']['prepareTurnoverDefinitionDispute']>[1];
const disputes = new WeakMap<WorkforceScenario, { input: TurnoverInput; owner: ExecutionContext }>();
const disputeDrafts = new WeakMap<WorkforceScenario, Awaited<ReturnType<Accounts['workforce']['prepareTurnoverDefinitionDispute']>>>();

function disputeFor(scenario: WorkforceScenario) {
  const dispute = disputes.get(scenario);
  if (!dispute) throw new Error('Expected conflicting turnover definitions');
  return dispute;
}

Given('two report users use different documented definitions for workforce turnover', async ({ workforceScenario }) => {
  const fixture = await workforceScenario.prepareStaffingReportAccounts();
  const { administrator } = fixture;
  const analyst = {
    ...administrator, principal: { ...administrator.principal, permissions: ['workforce.turnover_report.prepare'] },
  };
  const owner = {
    ...administrator, principal: {
      ...administrator.principal, id: randomUUID() as ExecutionContext['principal']['id'], permissions: ['workforce.turnover_definition.review'],
    },
  };
  accounts.set(workforceScenario, { ...fixture, analyst });
  disputes.set(workforceScenario, {
    owner, input: {
      reportId: randomUUID(), periodStart: '2026-01-01', periodEnd: '2026-03-31', ownerPrincipalId: owner.principal.id,
      selectedDefinition: 'Workforce handbook v2 counts voluntary departures divided by opening employee headcount.',
      alternateDefinition: 'Quarterly operations notes count all departures divided by average employee headcount.',
    },
  });
});

When('the analyst prepares a turnover report', async ({ workforceScenario }) => {
  const { workforce, analyst, employee } = reportAccounts(workforceScenario);
  const { input } = disputeFor(workforceScenario);
  expect(await workforce.prepareTurnoverDefinitionDispute(employee, input)).toEqual({ ok: false, error: { code: 'forbidden' } });
  const result = await workforce.prepareTurnoverDefinitionDispute(analyst, input);
  expect(await workforce.prepareTurnoverDefinitionDispute(analyst, input)).toEqual(result);
  expect(await workforce.prepareTurnoverDefinitionDispute(analyst, { ...input, selectedDefinition: 'A different definition' }))
    .toEqual({ ok: false, error: { code: 'conflict' } });
  disputeDrafts.set(workforceScenario, result);
});

Then('the report states the selected definition for the reporting period', async ({ workforceScenario }) => {
  const { input } = disputeFor(workforceScenario);
  expect(disputeDrafts.get(workforceScenario)).toEqual({
    ok: true, value: { ...input, comparison: 'withheld_pending_owner_review' },
  });
});

Then('the analyst flags the definition dispute for owner review rather than presenting the figures as directly comparable', async ({ workforceScenario }) => {
  const { workforce, analyst } = reportAccounts(workforceScenario);
  const { owner, input } = disputeFor(workforceScenario);
  expect(await workforce.listAssignedTurnoverDefinitionDisputes(analyst, {})).toEqual({ ok: false, error: { code: 'forbidden' } });
  expect(await workforce.listAssignedTurnoverDefinitionDisputes(owner, {})).toEqual({
    ok: true, value: [{ ...input, comparison: 'withheld_pending_owner_review' }],
  });
  expect(await workforce.listAssignedTurnoverDefinitionDisputes({
    ...owner, organizationId: randomUUID() as ExecutionContext['organizationId'],
  }, {})).toEqual({ ok: true, value: [] });
});

const workforceExportInput = {
  audience: 'workforce_planning' as const,
  groups: [
    { department: 'Operations', group: 'Dispatch', employeeCount: 8, internalBudgetMinor: 100000 },
    { department: 'Operations', group: 'Field services', employeeCount: 3 },
    { department: 'Facilities', group: 'Maintenance', employeeCount: 4 },
  ],
};
const exportDrafts = new WeakMap<WorkforceScenario, Awaited<ReturnType<Accounts['workforce']['prepareWorkforceReportExport']>>>();

Given('an analyst can export a workforce report that contains detailed groups', async ({ workforceScenario }) => {
  const fixture = await workforceScenario.prepareStaffingReportAccounts();
  const { administrator } = fixture;
  const analyst = {
    ...administrator, principal: { ...administrator.principal, permissions: ['workforce.report.export.planning'] },
  };
  accounts.set(workforceScenario, { ...fixture, analyst });
});

When('the analyst prepares an export for a named audience', async ({ workforceScenario }) => {
  const { workforce, analyst, employee } = reportAccounts(workforceScenario);
  expect(await workforce.prepareWorkforceReportExport(employee, workforceExportInput))
    .toEqual({ ok: false, error: { code: 'forbidden' } });
  exportDrafts.set(workforceScenario, await workforce.prepareWorkforceReportExport(analyst, workforceExportInput));
});

Then('the export contains only the fields required for that audience, with suitable detail', async ({ workforceScenario }) => {
  expect(exportDrafts.get(workforceScenario)).toMatchObject({
    ok: true, value: { audience: 'workforce_planning', rows: [{ department: 'Operations', employeeCount: 11 }], total: null },
  });
  const result = exportDrafts.get(workforceScenario);
  if (!result?.ok) throw new Error('Expected a workforce planning export draft');
  expect(result.value.rows).toEqual([{ department: 'Operations', employeeCount: 11 }]);
});

Then('any disclosure controls applied to the export are visible to the analyst', async ({ workforceScenario }) => {
  expect(exportDrafts.get(workforceScenario)).toMatchObject({
    ok: true, value: {
      status: 'requires_disclosure_review', minimumGroupSize: 5,
      controls: ['department_level_only', 'small_departments_suppressed', 'total_withheld'],
    },
  });
});

const identifiableExportDenials = new WeakMap<WorkforceScenario, Awaited<ReturnType<Accounts['workforce']['prepareWorkforceReportExport']>>>();

Given('an analyst lacks permission to export an identifiable workforce report', async ({ workforceScenario }) => {
  const fixture = await workforceScenario.prepareStaffingReportAccounts();
  const { workforce, administrator } = fixture;
  const analyst = {
    ...administrator, principal: { ...administrator.principal, permissions: ['workforce.report.export.planning'] },
  };
  expect(await workforce.prepareWorkforceReportExport(analyst, workforceExportInput)).toMatchObject({ ok: true });
  accounts.set(workforceScenario, { ...fixture, analyst });
});

When('the analyst requests that export', async ({ workforceScenario }) => {
  const { workforce, analyst } = reportAccounts(workforceScenario);
  const request = { audience: 'workforce_planning' as const, detail: 'identifiable' as const, reportId: randomUUID() };
  identifiableExportDenials.set(workforceScenario, await workforce.prepareWorkforceReportExport(analyst, request));
});

Then('the export is denied', async ({ workforceScenario }) => {
  expect(identifiableExportDenials.get(workforceScenario)).toMatchObject({ ok: false, error: { code: 'forbidden' } });
});

Then('no report data appears in the denial notice', async ({ workforceScenario }) => {
  expect(identifiableExportDenials.get(workforceScenario)).toEqual({ ok: false, error: { code: 'forbidden' } });
  const { workforce, analyst } = reportAccounts(workforceScenario);
  expect(await workforce.prepareWorkforceReportExport(analyst, {
    audience: 'workforce_planning', detail: 'identifiable', reportId: 'invalid identifier',
  })).toEqual({ ok: false, error: { code: 'forbidden' } });
});

const aggregateReports = new WeakMap<WorkforceScenario, string>();
const aggregatePresentations = new WeakMap<WorkforceScenario, Awaited<ReturnType<Accounts['workforce']['presentAggregateTrend']>>>();

function aggregateReportId(scenario: WorkforceScenario) {
  const id = aggregateReports.get(scenario);
  if (!id) throw new Error('Expected an aggregate workforce report');
  return id;
}

Given('a workforce report shows a group-level pattern but does not assess an individual worker', async ({ workforceScenario }) => {
  const fixture = await workforceScenario.prepareStaffingReportAccounts();
  const { administrator, workforce } = fixture;
  const analyst = {
    ...administrator,
    principal: { ...administrator.principal, permissions: ['workforce.staffing_report.prepare', 'workforce.aggregate_trend.present'] },
  };
  expect(await workforce.prepareOccupationStaffingReport(analyst, {})).toMatchObject({
    ok: true, value: { measures: [{ occupation: workforceScenario.employeeProfileDetails.occupation, employeeProfileCount: 1 }] },
  });
  accounts.set(workforceScenario, { ...fixture, analyst });
  aggregateReports.set(workforceScenario, randomUUID());
});

When('the analyst presents the report for review', async ({ workforceScenario }) => {
  const { workforce, analyst, employee } = reportAccounts(workforceScenario);
  const reportId = aggregateReportId(workforceScenario);
  expect(await workforce.presentAggregateTrend(employee, { reportId })).toEqual({ ok: false, error: { code: 'forbidden' } });
  aggregatePresentations.set(workforceScenario, await workforce.presentAggregateTrend(analyst, { reportId }));
});

Then('the report is presented as decision support rather than an individual decision', async ({ workforceScenario }) => {
  expect(aggregatePresentations.get(workforceScenario)).toEqual({
    ok: true, value: { reportId: aggregateReportId(workforceScenario), use: 'group_decision_support', individualAction: null },
  });
});

Then('any proposed individual action receives applicable human review. It also receives legal review.', async ({ workforceScenario }) => {
  const { workforce, analyst } = reportAccounts(workforceScenario);
  const reportId = aggregateReportId(workforceScenario);
  const proposalReference = 'Individually documented employment review proposal 18';
  const human = {
    ...analyst, principal: { ...analyst.principal, id: randomUUID() as ExecutionContext['principal']['id'],
      permissions: ['workforce.aggregate_trend.review.human', 'workforce.aggregate_trend.review.legal'] },
  };
  const legal = {
    ...analyst, principal: { ...analyst.principal, id: randomUUID() as ExecutionContext['principal']['id'],
      permissions: ['workforce.aggregate_trend.review.legal'] },
  };
  const humanReview = { reportId, kind: 'human' as const, reviewReference: 'Human review record 29' };
  const legalReview = { reportId, kind: 'legal' as const, reviewReference: 'Legal review record 31' };
  const pending = { proposalReference, humanReviewReference: null, legalReviewReference: null };
  expect(await workforce.presentAggregateTrend(analyst, { reportId, proposalReference })).toEqual({
    ok: true, value: { reportId, use: 'group_decision_support', individualAction: pending },
  });
  expect(await workforce.recordAggregateActionReview(analyst, humanReview)).toEqual({ ok: false, error: { code: 'forbidden' } });
  expect(await workforce.recordAggregateActionReview(human, humanReview)).toEqual({ ok: true, value: true });
  expect(await workforce.recordAggregateActionReview(human, legalReview)).toEqual({ ok: false, error: { code: 'conflict' } });
  expect(await workforce.presentAggregateTrend(analyst, { reportId })).toMatchObject({
    ok: true, value: { individualAction: { humanReviewReference: humanReview.reviewReference, legalReviewReference: null } },
  });
  expect(await workforce.recordAggregateActionReview({
    ...legal, organizationId: randomUUID() as ExecutionContext['organizationId'],
  }, legalReview)).toEqual({ ok: false, error: { code: 'conflict' } });
  expect(await workforce.recordAggregateActionReview(legal, legalReview)).toEqual({ ok: true, value: true });
  expect(await workforce.presentAggregateTrend(analyst, { reportId })).toEqual({
    ok: true, value: { reportId, use: 'group_decision_support', individualAction: {
      proposalReference, humanReviewReference: humanReview.reviewReference, legalReviewReference: legalReview.reviewReference,
    } },
  });
});

const managerReports = new WeakMap<WorkforceScenario, Awaited<ReturnType<Accounts['workforce']['getOwnTeamPlanningReport']>>>();

function saveManagerReportAccount(workforceScenario: WorkforceScenario, fixture: Accounts) {
  const { administrator } = fixture;
  const managerId = workforceScenario.employeeProfileDetails.managerId;
  const manager = {
    ...administrator, principal: {
      ...administrator.principal, id: managerId as ExecutionContext['principal']['id'],
      permissions: ['workforce.team_planning_report.read'],
    },
  };
  accounts.set(workforceScenario, { ...fixture, analyst: manager });
}

Given('a manager has permission to view an aggregated report for a defined staffing purpose', async ({ workforceScenario }) => {
  const fixture = await workforceScenario.prepareStaffingReportAccounts();
  const { administrator, workforce } = fixture;
  const profiles = { ...administrator, principal: { ...administrator.principal, permissions: ['workforce.employee_profile.create'] } };
  const managerId = workforceScenario.employeeProfileDetails.managerId;
  for (const assignedManagerId of [managerId, managerId, managerId, managerId, randomUUID()]) {
    expect(await workforce.createEmployeeProfile(profiles, {
      ...workforceScenario.employeeProfileDetails, personId: randomUUID(), managerId: assignedManagerId,
    })).toMatchObject({ ok: true });
  }
  saveManagerReportAccount(workforceScenario, fixture);
});

When('the manager reviews the report', async ({ workforceScenario }) => {
  const { workforce, employee, analyst: manager } = reportAccounts(workforceScenario);
  expect(await workforce.getOwnTeamPlanningReport(employee, {})).toEqual({ ok: false, error: { code: 'forbidden' } });
  managerReports.set(workforceScenario, await workforce.getOwnTeamPlanningReport(manager, {}));
});

Then('the manager sees the stated metric definition, reporting period, relevant data limitations', async ({ workforceScenario }) => {
  const { analyst: manager } = reportAccounts(workforceScenario);
  expect(managerReports.get(workforceScenario)).toMatchObject({
    ok: true, value: {
      purpose: 'team_staffing_planning', period: { kind: 'snapshot', asOf: manager.now },
      metricDefinition: 'Number of employee profiles assigned directly to the signed-in manager on the snapshot date.',
      limitations: [
        'Counts use recorded profile assignments.',
        'An employee profile count does not measure vacancies, availability, or full-time equivalents.',
      ],
    },
  });
});

Then('the report does not expose worker-level details the manager does not need', async ({ workforceScenario }) => {
  const { workforce, analyst: manager } = reportAccounts(workforceScenario);
  const report = managerReports.get(workforceScenario);
  if (!report?.ok) throw new Error('Expected an authorized team planning report');
  expect(Object.keys(report.value).sort()).toEqual([
    'disclosure', 'employeeProfileCount', 'limitations', 'metricDefinition', 'period', 'purpose',
  ]);
  expect(report.value.employeeProfileCount).toBe(5);
  expect(report.value.disclosure).toBe('available');
  expect(await workforce.getOwnTeamPlanningReport({
    ...manager, organizationId: randomUUID() as ExecutionContext['organizationId'],
  }, {})).toMatchObject({ ok: true, value: { employeeProfileCount: null, disclosure: 'suppressed_small_team' } });
});

Given('a requested team breakdown could identify a worker because the group is small', async ({ workforceScenario }) => {
  const fixture = await workforceScenario.prepareStaffingReportAccounts();
  const { administrator, workforce } = fixture;
  const analyst = {
    ...administrator, principal: { ...administrator.principal, permissions: ['workforce.staffing_report.prepare'] },
  };
  expect(await workforce.prepareStaffingReport(analyst, { purpose, measures: ['employee_profile_count'] }))
    .toMatchObject({ ok: true, value: { measures: [{ measure: 'employee_profile_count', count: 1 }] } });
  saveManagerReportAccount(workforceScenario, fixture);
});

When('the manager views the report', async ({ workforceScenario }) => {
  const { workforce, analyst: manager } = reportAccounts(workforceScenario);
  managerReports.set(workforceScenario, await workforce.getOwnTeamPlanningReport(manager, {}));
});

Then('the risky detail is suppressed or combined', async ({ workforceScenario }) => {
  const report = managerReports.get(workforceScenario);
  if (!report?.ok) throw new Error('Expected a protected team planning report');
  expect(report.value.employeeProfileCount).toBeNull();
  expect(Object.keys(report.value).sort()).toEqual([
    'disclosure', 'employeeProfileCount', 'limitations', 'metricDefinition', 'period', 'purpose',
  ]);
});

Then('the manager sees that the detail is unavailable because disclosure risk remains', async ({ workforceScenario }) => {
  expect(managerReports.get(workforceScenario)).toMatchObject({
    ok: true, value: { disclosure: 'suppressed_small_team' },
  });
});

const proposedDecisionReview = {
  source: 'automated_score',
  scope: 'Team staffing scorecard for the current planning period',
  limitations: 'The score summarizes staffing patterns and does not assess individual performance.',
} as const;

Given('a manager proposes to use a workforce trend or automated score to make an individual employment decision', async ({ workforceScenario }) => {
  const fixture = await workforceScenario.prepareStaffingReportAccounts();
  const { administrator } = fixture;
  const manager = {
    ...administrator, principal: {
      ...administrator.principal,
      id: workforceScenario.employeeProfileDetails.managerId as ExecutionContext['principal']['id'],
      permissions: ['workforce.aggregate_trend.present'],
    },
  };
  accounts.set(workforceScenario, { ...fixture, analyst: manager });
  aggregateReports.set(workforceScenario, randomUUID());
});

When('the manager submits the proposed use for review', async ({ workforceScenario }) => {
  const { workforce, analyst: manager, employee } = reportAccounts(workforceScenario);
  const input = {
    reportId: aggregateReportId(workforceScenario),
    proposalReference: 'Employment decision request 42',
    decisionReview: proposedDecisionReview,
  };
  expect(await workforce.presentAggregateTrend(employee, input)).toEqual({ ok: false, error: { code: 'forbidden' } });
  expect(await workforce.presentAggregateTrend(manager, {
    ...input, decisionReview: { ...proposedDecisionReview, limitations: '' },
  })).toEqual({ ok: false, error: { code: 'invalid_input' } });
  expect(await workforce.presentAggregateTrend(manager, input)).toMatchObject({
    ok: true, value: { individualAction: {
      proposalReference: input.proposalReference, humanReviewReference: null, legalReviewReference: null,
    } },
  });
  expect(await workforce.presentAggregateTrend(manager, {
    ...input, decisionReview: { ...proposedDecisionReview, source: 'workforce_trend' },
  })).toEqual({ ok: false, error: { code: 'conflict' } });
  const reviewer = {
    ...manager, principal: {
      ...manager.principal, id: randomUUID() as ExecutionContext['principal']['id'],
      permissions: ['workforce.aggregate_trend.review.human'],
    },
  };
  const review = { reportId: input.reportId, forReview: true } as const;
  expect(await workforce.presentAggregateTrend(manager, review)).toEqual({ ok: false, error: { code: 'forbidden' } });
  expect(await workforce.presentAggregateTrend({
    ...reviewer, organizationId: randomUUID() as ExecutionContext['organizationId'],
  }, review)).toMatchObject({ ok: true, value: { individualAction: null } });
  aggregatePresentations.set(workforceScenario, await workforce.presentAggregateTrend(reviewer, review));
});

Then("the report's scope is considered with its limitations before the decision", async ({ workforceScenario }) => {
  expect(aggregatePresentations.get(workforceScenario)).toMatchObject({
    ok: true, value: {
      use: 'group_decision_support',
      individualAction: { humanReviewReference: null, legalReviewReference: null },
      decisionReview: proposedDecisionReview,
    },
  });
});

Then('any applicable discrimination or automated-decision safeguards are identified', async ({ workforceScenario }) => {
  expect(aggregatePresentations.get(workforceScenario)).toMatchObject({
    ok: true, value: { decisionReview: { safeguards: ['discrimination_review', 'automated_decision_review'] } },
  });
  const { workforce, analyst: manager } = reportAccounts(workforceScenario);
  expect(await workforce.presentAggregateTrend(manager, {
    reportId: randomUUID(), proposalReference: 'Employment decision request 43',
    decisionReview: { ...proposedDecisionReview, source: 'workforce_trend' },
  })).toMatchObject({ ok: true, value: { decisionReview: { safeguards: ['discrimination_review'] } } });
});

const reportAccessRequests = new WeakMap<WorkforceScenario, {
  allowed: string;
  wrongPurpose: string;
  wrongRole: string;
  profileId: string;
}>();

function accessRequests(scenario: WorkforceScenario) {
  const requests = reportAccessRequests.get(scenario);
  if (!requests) throw new Error('Expected workforce report access requests');
  return requests;
}

Given('a workforce report includes personal data when a user requests access', async ({ workforceScenario }) => {
  const fixture = await workforceScenario.prepareStaffingReportAccounts();
  const { workforce, administrator, employee } = fixture;
  const creator = {
    ...administrator, principal: { ...administrator.principal, permissions: ['workforce.employee_profile.create'] },
  };
  const profile = await workforce.createEmployeeProfile(creator, {
    ...workforceScenario.employeeProfileDetails, personId: randomUUID(),
  });
  if (!profile.ok) throw new Error('Expected an employee assignment report source');
  const requests = { allowed: randomUUID(), wrongPurpose: randomUUID(), wrongRole: randomUUID(), profileId: profile.value.id };
  const analyst = {
    ...employee, principal: { ...employee.principal, permissions: ['workforce.report.assignment_detail.read'] },
  };
  accounts.set(workforceScenario, { ...fixture, analyst });
  reportAccessRequests.set(workforceScenario, requests);

  expect(await workforce.requestWorkforceReportAccess(analyst, {
    requestId: requests.allowed, profileId: requests.profileId, purpose: 'assignment_review',
  })).toEqual({ ok: true, value: true });
  expect(await workforce.requestWorkforceReportAccess(analyst, {
    requestId: requests.wrongPurpose, profileId: requests.profileId, purpose: 'staffing_planning',
  })).toEqual({ ok: true, value: true });
  expect(await workforce.requestWorkforceReportAccess(employee, {
    requestId: requests.wrongRole, profileId: requests.profileId, purpose: 'assignment_review',
  })).toEqual({ ok: true, value: true });
  expect(await workforce.readAuthorizedWorkforceReport(analyst, { requestId: requests.allowed }))
    .toEqual({ ok: false, error: { code: 'forbidden' } });
});

When('the access owner reviews the request', async ({ workforceScenario }) => {
  const { workforce, administrator, analyst } = reportAccounts(workforceScenario);
  const requests = accessRequests(workforceScenario);
  const reviewer = {
    ...administrator, principal: { ...administrator.principal, permissions: ['workforce.report.access.review'] },
  };
  expect(await workforce.reviewWorkforceReportAccess(analyst, { requestId: requests.allowed }))
    .toEqual({ ok: false, error: { code: 'forbidden' } });
  expect(await workforce.reviewWorkforceReportAccess({
    ...analyst, principal: { ...analyst.principal, permissions: ['workforce.report.access.review'] },
  }, { requestId: requests.allowed })).toEqual({ ok: false, error: { code: 'not_found' } });
  expect(await workforce.reviewWorkforceReportAccess({
    ...reviewer, organizationId: randomUUID() as ExecutionContext['organizationId'],
  }, { requestId: requests.allowed })).toEqual({ ok: false, error: { code: 'not_found' } });

  for (const [requestId, outcome] of [[requests.allowed, 'granted'], [requests.wrongPurpose, 'denied'], [requests.wrongRole, 'denied']]) {
    expect(await workforce.reviewWorkforceReportAccess(reviewer, { requestId }))
      .toMatchObject({ ok: true, value: { outcome } });
  }
});

Then("access is granted only when the user's role, considered alongside the stated purpose, justifies the report detail", async ({ workforceScenario }) => {
  const { workforce, analyst, employee } = reportAccounts(workforceScenario);
  const requests = accessRequests(workforceScenario);
  expect(await workforce.readAuthorizedWorkforceReport(analyst, { requestId: requests.allowed })).toEqual({
    ok: true, value: {
      jobTitle: workforceScenario.employeeProfileDetails.jobTitle, workLocation: workforceScenario.employeeProfileDetails.workLocation,
    },
  });
  for (const requestId of [requests.wrongPurpose, requests.wrongRole]) {
    expect(await workforce.readAuthorizedWorkforceReport(analyst, { requestId }))
      .toEqual({ ok: false, error: { code: 'forbidden' } });
  }
  expect(await workforce.readAuthorizedWorkforceReport(employee, { requestId: requests.allowed }))
    .toEqual({ ok: false, error: { code: 'forbidden' } });
  expect(await workforce.readAuthorizedWorkforceReport({
    ...analyst, principal: { ...analyst.principal, id: randomUUID() as ExecutionContext['principal']['id'] },
  }, { requestId: requests.allowed })).toEqual({ ok: false, error: { code: 'forbidden' } });
});

Then('the access decision is recorded for later review', async ({ workforceScenario }) => {
  const { workforce, administrator, analyst } = reportAccounts(workforceScenario);
  const requests = accessRequests(workforceScenario);
  const reviewer = {
    ...administrator, principal: { ...administrator.principal, permissions: ['workforce.report.access.review'] },
    now: new Date(administrator.now.getTime() + 1000),
  };
  for (const [requestId, purpose, requesterHadDetailPermission, outcome] of [
    [requests.allowed, 'assignment_review', true, 'granted'],
    [requests.wrongPurpose, 'staffing_planning', true, 'denied'],
    [requests.wrongRole, 'assignment_review', false, 'denied'],
  ] as const) {
    expect(await workforce.getWorkforceReportAccessDecision(reviewer, { requestId })).toEqual({
      ok: true, value: {
        requestId, profileId: requests.profileId, purpose, requesterId: analyst.principal.id,
        requesterHadDetailPermission, outcome, reviewedBy: administrator.principal.id, reviewedAt: administrator.now,
      },
    });
  }
});

const sourceDisputes = new WeakMap<WorkforceScenario, {
  profileId: string;
  requestId: string;
}>();
const disputeReviews = new WeakMap<WorkforceScenario, Awaited<ReturnType<Accounts['workforce']['reviewOccupationSourceDisputes']>>>();

function sourceDispute(scenario: WorkforceScenario) {
  const dispute = sourceDisputes.get(scenario);
  if (!dispute) throw new Error('Expected an occupation correction request');
  return dispute;
}

Given('a worker disputes information that feeds a workforce report', async ({ workforceScenario }) => {
  const fixture = await workforceScenario.prepareStaffingReportAccounts();
  const { workforce, employee, administrator } = fixture;
  const profileId = workforceScenario.employeeProfileId;
  if (!profileId) throw new Error('Expected a linked employee profile');
  const analyst = {
    ...administrator, principal: { ...administrator.principal, permissions: ['workforce.staffing_report.prepare'] },
  };
  const unrelated = await workforce.submitEmployeeProfileCorrectionRequest(employee, { field: 'jobTitle', proposedValue: 'Team Lead' });
  expect(unrelated).toMatchObject({ ok: true, value: { status: 'pending' } });
  const before = await workforce.prepareOccupationStaffingReport(analyst, {});
  expect(before).toMatchObject({ ok: true, value: { source: 'employee_profiles' } });
  if (before.ok) expect(before.value.dataQuality).toBeUndefined();

  const request = await workforce.submitEmployeeProfileCorrectionRequest(employee, workforceScenario.employeeCorrectionRequestDetails);
  if (!request.ok) throw new Error('Expected the worker’s occupation dispute to be submitted');
  accounts.set(workforceScenario, { ...fixture, analyst });
  sourceDisputes.set(workforceScenario, { profileId, requestId: request.value.requestId });
});

When('the people operations owner reviews the dispute', async ({ workforceScenario }) => {
  const { workforce, administrator, employee } = reportAccounts(workforceScenario);
  const { profileId } = sourceDispute(workforceScenario);
  const owner = {
    ...administrator, principal: { ...administrator.principal, permissions: ['workforce.employee_profile.correct'] },
  };
  expect(await workforce.reviewOccupationSourceDisputes(employee, { profileId }))
    .toEqual({ ok: false, error: { code: 'forbidden' } });
  expect(await workforce.reviewOccupationSourceDisputes({
    ...owner, organizationId: randomUUID() as ExecutionContext['organizationId'],
  }, { profileId })).toMatchObject({ ok: true, value: { pendingRequestIds: [] } });
  disputeReviews.set(workforceScenario, await workforce.reviewOccupationSourceDisputes(owner, { profileId }));
});

Then('the owner identifies the responsible source-record owner', async ({ workforceScenario }) => {
  expect(disputeReviews.get(workforceScenario)).toEqual({
    ok: true, value: {
      source: 'employee_profiles',
      sourceRecordOwnerPermission: 'workforce.employee_profile.correct',
      pendingRequestIds: [sourceDispute(workforceScenario).requestId],
    },
  });
});

Then('affected reports are marked for refresh or review while the dispute remains unresolved', async ({ workforceScenario }) => {
  const { workforce, administrator, analyst } = reportAccounts(workforceScenario);
  expect(await workforce.prepareOccupationStaffingReport(analyst, {})).toEqual({
    ok: true, value: {
      period: { kind: 'snapshot', asOf: analyst.now },
      source: 'employee_profiles',
      measures: [{ occupation: workforceScenario.employeeProfileDetails.occupation, employeeProfileCount: 1 }],
      dataQuality: 'review_required_source_dispute',
    },
  });
  const otherOrganization = await workforce.prepareOccupationStaffingReport({
    ...analyst, organizationId: randomUUID() as ExecutionContext['organizationId'],
  }, {});
  expect(otherOrganization).toMatchObject({ ok: true, value: { measures: [] } });
  if (otherOrganization.ok) expect(otherOrganization.value.dataQuality).toBeUndefined();

  const owner = {
    ...administrator, principal: { ...administrator.principal, permissions: ['workforce.employee_profile.correct'] },
    now: new Date(administrator.now.getTime() + 1000),
  };
  expect(await workforce.decideEmployeeProfileCorrectionRequest(owner, {
    requestId: sourceDispute(workforceScenario).requestId,
    outcome: 'corrected',
    reason: 'The source-record owner verified the worker’s occupation.',
  })).toMatchObject({ ok: true, value: { outcome: 'corrected' } });

  const refreshed = await workforce.prepareOccupationStaffingReport({ ...analyst, now: owner.now }, {});
  expect(refreshed).toMatchObject({
    ok: true, value: { measures: [
      { occupation: workforceScenario.employeeCorrectionRequestDetails.proposedValue, employeeProfileCount: 1 },
    ] },
  });
  if (refreshed.ok) expect(refreshed.value.dataQuality).toBeUndefined();
});

type AnalyticsRetentionRule = Parameters<Accounts['workforce']['registerAnalyticsRetention']>[1];
const analyticsRetentionRules = new WeakMap<WorkforceScenario, AnalyticsRetentionRule>();

function analyticsRetentionRule(scenario: WorkforceScenario) {
  const rule = analyticsRetentionRules.get(scenario);
  if (!rule) throw new Error('Expected a registered analytics retention rule');
  return rule;
}

Given('a workforce analytics dataset has a defined purpose, with a retention rule', async ({ workforceScenario }) => {
  const fixture = await workforceScenario.prepareStaffingReportAccounts();
  const { workforce, administrator, employee } = fixture;
  const analyst = {
    ...administrator, principal: { ...administrator.principal, permissions: ['workforce.analytics_retention.review'] },
  };
  const rule = {
    datasetId: randomUUID(), purpose: 'Annual aggregate workforce planning',
    policyReference: 'Workforce analytics retention policy section 4',
    ownerPrincipalId: analyst.principal.id,
    retentionEndsOn: new Date(analyst.now.getTime() + 86_400_000).toISOString().slice(0, 10),
  };
  const registrar = {
    ...employee, principal: { ...employee.principal, permissions: ['workforce.analytics_retention.register'] },
  };
  expect(await workforce.registerAnalyticsRetention(registrar, rule)).toEqual({ ok: true, value: true });
  expect(await workforce.getAnalyticsRetentionReview(analyst, { datasetId: rule.datasetId })).toMatchObject({
    ok: true, value: { ...rule, status: 'not_due', lastDecision: null },
  });
  accounts.set(workforceScenario, { ...fixture, analyst });
  analyticsRetentionRules.set(workforceScenario, rule);
});

When('the dataset reaches the end of its approved retention period', async ({ workforceScenario }) => {
  const fixture = reportAccounts(workforceScenario);
  const rule = analyticsRetentionRule(workforceScenario);
  const analyst = { ...fixture.analyst, now: new Date(rule.retentionEndsOn) };
  accounts.set(workforceScenario, { ...fixture, analyst });
  expect(await fixture.workforce.getAnalyticsRetentionReview(analyst, { datasetId: rule.datasetId })).toEqual({
    ok: true, value: { ...rule, status: 'review_required', reviewOn: rule.retentionEndsOn, lastDecision: null },
  });
});

Then('the responsible owner reviews deletion or continued retention under the applicable legal basis, with safeguards', async ({ workforceScenario }) => {
  const { workforce, analyst, employee } = reportAccounts(workforceScenario);
  const rule = analyticsRetentionRule(workforceScenario);
  const review = {
    datasetId: rule.datasetId, reviewOn: rule.retentionEndsOn, outcome: 'refer_for_deletion',
    legalBasis: 'Approved retention schedule and completed preservation check',
    safeguards: 'Verify authorization before deleting the stored extract.',
  } as const;
  expect(await workforce.recordAnalyticsRetentionDecision(employee, review)).toEqual({ ok: false, error: { code: 'forbidden' } });
  expect(await workforce.recordAnalyticsRetentionDecision({
    ...analyst, principal: { ...analyst.principal, id: employee.principal.id },
  }, review)).toEqual({ ok: false, error: { code: 'not_found' } });
  expect(await workforce.recordAnalyticsRetentionDecision({
    ...analyst, organizationId: randomUUID() as ExecutionContext['organizationId'],
  }, review)).toEqual({ ok: false, error: { code: 'not_found' } });
  expect(await workforce.recordAnalyticsRetentionDecision(analyst, { ...review, safeguards: '' }))
    .toEqual({ ok: false, error: { code: 'invalid_input' } });
});

Then('any approved exception has a documented reason alongside its review date', async ({ workforceScenario }) => {
  const { workforce, analyst } = reportAccounts(workforceScenario);
  const rule = analyticsRetentionRule(workforceScenario);
  const exception = {
    datasetId: rule.datasetId, reviewOn: rule.retentionEndsOn, outcome: 'retain_exception',
    legalBasis: 'Documented preservation requirement for an open audit',
    safeguards: 'Restrict the extract to the audit team and log access.',
    exceptionReason: 'The approved audit remains open.',
    nextReviewOn: new Date(analyst.now.getTime() + 7 * 86_400_000).toISOString().slice(0, 10),
  } as const;
  expect(await workforce.recordAnalyticsRetentionDecision(analyst, { ...exception, exceptionReason: '' }))
    .toEqual({ ok: false, error: { code: 'invalid_input' } });
  expect(await workforce.recordAnalyticsRetentionDecision(analyst, { ...exception, nextReviewOn: rule.retentionEndsOn }))
    .toEqual({ ok: false, error: { code: 'invalid_input' } });
  const decision = {
    ok: true, value: {
      ...rule, reviewOn: exception.nextReviewOn, status: 'not_due',
      lastDecision: { ...exception, reviewedBy: analyst.principal.id, reviewedAt: analyst.now },
    },
  };
  expect(await workforce.recordAnalyticsRetentionDecision(analyst, exception)).toEqual(decision);
  expect(await workforce.getAnalyticsRetentionReview(analyst, { datasetId: rule.datasetId })).toEqual(decision);
  expect(await workforce.recordAnalyticsRetentionDecision(analyst, exception)).toEqual({ ok: false, error: { code: 'conflict' } });

  const nextReview = { ...analyst, now: new Date(exception.nextReviewOn) };
  expect(await workforce.getAnalyticsRetentionReview(nextReview, { datasetId: rule.datasetId }))
    .toMatchObject({ ok: true, value: { reviewOn: exception.nextReviewOn, status: 'review_required' } });
  const referral = {
    datasetId: rule.datasetId, reviewOn: exception.nextReviewOn, outcome: 'refer_for_deletion',
    legalBasis: 'Approved retention schedule after the preservation requirement ended',
    safeguards: 'Obtain deletion authorization and retain the disposition record.',
  } as const;
  expect(await workforce.recordAnalyticsRetentionDecision(nextReview, referral)).toMatchObject({
    ok: true, value: { status: 'referred_for_deletion', lastDecision: referral },
  });
});

const automatedDecisionContext = {
  source: 'automated_score',
  scope: 'Proposed automatic selection for a consequential employment action',
  limitations: 'The model score alone would determine the proposed action.',
  solelyAutomatedSignificantEffects: true,
} as const;

const conditionalAssessment = {
  jurisdiction: 'Applicable EU member-state jurisdiction',
  legalAssessmentReference: 'Counsel assessment of proposed use under GDPR Article 22',
  restriction: 'conditional',
  safeguards: {
    humanReview: 'An authorized specialist can reconsider and reverse the proposed outcome.',
    opportunityToExpressView: 'The affected person can submit their account to the specialist.',
    contestRoute: 'The affected person can contest the outcome through the review case channel.',
  },
} as const;

Given('a proposed workforce decision may be made solely by automated processing, with significant effects on a person', async ({ workforceScenario }) => {
  const fixture = await workforceScenario.prepareStaffingReportAccounts();
  const { workforce, employee } = fixture;
  const analyst = {
    ...employee, principal: { ...employee.principal, permissions: ['workforce.aggregate_trend.present'] },
  };
  const reportId = randomUUID();
  expect(await workforce.presentAggregateTrend(analyst, {
    reportId, proposalReference: 'Proposed solely automated workforce decision',
    decisionReview: automatedDecisionContext,
  })).toMatchObject({
    ok: true, value: {
      use: 'group_decision_support',
      solelyAutomatedReview: { status: 'assessment_required', assessment: null },
    },
  });
  accounts.set(workforceScenario, { ...fixture, analyst });
  aggregateReports.set(workforceScenario, reportId);
});

When('the decision owner assesses the proposed use', async ({ workforceScenario }) => {
  const { workforce, analyst, administrator } = reportAccounts(workforceScenario);
  const reportId = aggregateReportId(workforceScenario);
  const assessment = { reportId, ...conditionalAssessment };
  const owner = {
    ...administrator, principal: {
      ...administrator.principal, permissions: ['workforce.aggregate_trend.review.legal', 'workforce.aggregate_trend.review.human'],
    },
  };
  expect(await workforce.recordSolelyAutomatedDecisionAssessment(analyst, assessment))
    .toEqual({ ok: false, error: { code: 'forbidden' } });
  expect(await workforce.recordSolelyAutomatedDecisionAssessment({
    ...owner, principal: { ...owner.principal, id: analyst.principal.id },
  }, assessment)).toEqual({ ok: false, error: { code: 'conflict' } });
  expect(await workforce.recordSolelyAutomatedDecisionAssessment({
    ...owner, organizationId: randomUUID() as ExecutionContext['organizationId'],
  }, assessment)).toEqual({ ok: false, error: { code: 'conflict' } });
  expect(await workforce.recordSolelyAutomatedDecisionAssessment(owner, {
    ...assessment, safeguards: { ...assessment.safeguards, contestRoute: '' },
  })).toEqual({ ok: false, error: { code: 'invalid_input' } });
  expect(await workforce.recordSolelyAutomatedDecisionAssessment(owner, assessment)).toEqual({ ok: true, value: true });
  expect(await workforce.recordAggregateActionReview(owner, {
    reportId, kind: 'human', reviewReference: 'An independent human review is still needed',
  })).toEqual({ ok: false, error: { code: 'conflict' } });
  aggregatePresentations.set(workforceScenario, await workforce.presentAggregateTrend(analyst, { reportId }));
});

Then('the owner identifies whether local law restricts the decision', async ({ workforceScenario }) => {
  const { workforce, analyst, administrator } = reportAccounts(workforceScenario);
  expect(aggregatePresentations.get(workforceScenario)).toMatchObject({
    ok: true, value: { solelyAutomatedReview: { assessment: {
      jurisdiction: conditionalAssessment.jurisdiction, restriction: 'conditional',
      legalAssessmentReference: conditionalAssessment.legalAssessmentReference,
      assessedBy: administrator.principal.id,
    } } },
  });
  const reportId = randomUUID();
  expect(await workforce.presentAggregateTrend(analyst, {
    reportId, proposalReference: 'Proposal with unresolved local-law assessment', decisionReview: automatedDecisionContext,
  })).toMatchObject({ ok: true });
  expect(await workforce.recordSolelyAutomatedDecisionAssessment({
    ...administrator, principal: { ...administrator.principal, permissions: ['workforce.aggregate_trend.review.legal'] },
  }, {
    reportId, jurisdiction: conditionalAssessment.jurisdiction,
    legalAssessmentReference: 'Legal restriction undetermined pending counsel review', restriction: 'unresolved',
  })).toEqual({ ok: true, value: true });
  expect(await workforce.presentAggregateTrend(analyst, { reportId })).toMatchObject({
    ok: true, value: { solelyAutomatedReview: { status: 'use_blocked' } },
  });
});

Then('any required human review, opportunity to express a view, contest route are specified before use', async ({ workforceScenario }) => {
  expect(aggregatePresentations.get(workforceScenario)).toMatchObject({
    ok: true, value: {
      use: 'group_decision_support',
      individualAction: { humanReviewReference: null },
      solelyAutomatedReview: {
        status: 'safeguards_documented',
        assessment: { safeguards: conditionalAssessment.safeguards },
      },
    },
  });
});
