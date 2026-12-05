import { expect } from '@playwright/test';
import { Given, When, Then } from '../../support/fixtures';

const concern = 'I raised a concern about my manager changing the scheduling process.';
const description = 'After I raised the concern, my manager removed me from all weekend shifts.';
const submittedReports = new WeakMap<object, { concernId: string; reportId: string }>();

Given('an employee has raised a workplace concern', async ({ workforceScenario }) => {
  await workforceScenario.prepareOwnEmployeeProfile();
  expect(await workforceScenario.designateEmployeeConcernContact()).toEqual({ ok: true, value: true });
  const result = await workforceScenario.submitEmployeeManagerConcern(concern);
  if (!result.ok) throw new Error('Expected the original concern to be accepted');
  expect(await workforceScenario.listRetaliationReports()).toEqual({ ok: true, value: [] });
});

When('the employee reports a new adverse treatment as possible retaliation', async ({ workforceScenario }) => {
  expect(await workforceScenario.reportPossibleRetaliation(description, 'manager')).toEqual({
    ok: false, error: { code: 'not_found' },
  });
  const report = await workforceScenario.reportPossibleRetaliation(description);
  const original = await workforceScenario.readOwnEmployeeManagerConcern();
  if (!report.ok || !original.ok) throw new Error('Expected the linked retaliation report and original concern');
  submittedReports.set(workforceScenario, { reportId: report.value, concernId: original.value.concernId });
});

Then('the new report is available for prompt assessment', async ({ workforceScenario }) => {
  const report = submittedReports.get(workforceScenario);
  if (!report) throw new Error('Expected the submitted retaliation report');
  expect(await workforceScenario.listRetaliationReports()).toEqual({
    ok: true, value: [{ ...report, description, assessmentStatus: 'awaiting_assessment', receivedAt: expect.any(Date) }],
  });
});

Then('it is not hidden from authorized case handlers because the original matter is pending', async ({ workforceScenario }) => {
  expect(await workforceScenario.readEmployeeManagerConcernForTriage()).toEqual({
    ok: true, value: expect.objectContaining({ concernText: concern, intakeStatus: 'received', evidence: [] }),
  });
  for (const viewer of ['manager', 'other_organization'] as const) {
    expect(await workforceScenario.listRetaliationReports(viewer)).toEqual({
      ok: false, error: { code: 'not_found' },
    });
  }
  expect(await workforceScenario.listRetaliationReports('contact', false)).toEqual({
    ok: false, error: { code: 'forbidden' },
  });
});
