import { expect } from '@playwright/test';
import { Given, When, Then } from '../../support/fixtures';

Given('an employee is expected to record worked time', async ({ timekeepingScenario }) => {
  await timekeepingScenario.setUpEmployee();
});

When('the employee records a shift with start time, end time, any unpaid break', async ({ timekeepingScenario }) => {
  await timekeepingScenario.recordWorkedShift();
});

Then('the employee can review the entry, including its current status', async ({ timekeepingScenario }) => {
  expect(timekeepingScenario.recordedShift).toMatchObject({
    ok: true,
    value: {
      ...timekeepingScenario.shift,
      status: 'submitted',
    },
  });
});
Given('an employee has submitted a time record with incorrect shift values', async ({ timekeepingScenario }) => {
  await timekeepingScenario.setUpEmployeeWithIncorrectShift();
});

When('the employee requests new start and end times and an unpaid break with a reason', async ({ timekeepingScenario }) => {
  await timekeepingScenario.requestWorkedShiftCorrection();
});

Then('the employee can see the proposed shift values and reason pending review while the submitted time record remains unchanged', async ({ timekeepingScenario }) => {
  await timekeepingScenario.reviewShiftCorrection();
  expect(timekeepingScenario.reviewedCorrection).toMatchObject({
    ok: true,
    value: {
      status: 'pending',
      reason: timekeepingScenario.correctionReason,
      submittedShift: {
        ...timekeepingScenario.shift,
        status: 'submitted',
      },
      proposedShift: timekeepingScenario.correctedShift,
      decisionHistory: [
        expect.objectContaining({
          eventType: 'requested',
          status: 'pending',
          reason: timekeepingScenario.correctionReason,
        }),
      ],
    },
  });
});

Given('an employee has requested a correction to a submitted time record', async ({ timekeepingScenario }) => {
  await timekeepingScenario.setUpEmployeeWithPendingCorrection();
});

When('an authorized approver reviews the pending correction', async ({ timekeepingScenario }) => {
  await timekeepingScenario.reviewPendingCorrectionAsApprover();
});

Then('the approver can see the submitted shift, proposed values, employee reason, and request history', async ({ timekeepingScenario }) => {
  expect(timekeepingScenario.reviewedCorrectionAsApprover).toMatchObject({
    ok: true,
    value: {
      status: 'pending',
      reason: timekeepingScenario.correctionReason,
      submittedShift: {
        ...timekeepingScenario.shift,
        status: 'submitted',
      },
      proposedShift: timekeepingScenario.correctedShift,
      decisionHistory: [
        expect.objectContaining({
          eventType: 'requested',
          status: 'pending',
          reason: timekeepingScenario.correctionReason,
        }),
      ],
    },
  });
});

When('an authorized approver approves the pending correction', async ({ timekeepingScenario }) => {
  await timekeepingScenario.approvePendingCorrectionAsApprover();
});

Then('the employee can see the approved replacement values and original shift in correction history', async ({ timekeepingScenario }) => {
  await timekeepingScenario.reviewApprovedCorrectionAsEmployee();
  expect(timekeepingScenario.correctionApprovalResult).toMatchObject({ ok: true });
  expect(timekeepingScenario.approvedCorrectionForEmployee).toMatchObject({
    ok: true,
    value: {
      status: 'approved',
      submittedShift: { ...timekeepingScenario.shift, status: 'submitted' },
      proposedShift: timekeepingScenario.correctedShift,
      decisionHistory: [
        expect.objectContaining({ eventType: 'requested', status: 'pending', reason: timekeepingScenario.correctionReason }),
        expect.objectContaining({ eventType: 'approved', status: 'approved' }),
      ],
    },
  });
});

When('an authorized approver declines the pending correction with a reason', async ({ timekeepingScenario }) => {
  await timekeepingScenario.declinePendingCorrectionAsApprover();
});

Then('the employee can see the declined status and reviewer reason in history while the submitted shift remains unchanged', async ({ timekeepingScenario }) => {
  await timekeepingScenario.reviewDeclinedCorrectionAsEmployee();
  expect(timekeepingScenario.correctionDeclineResult).toMatchObject({ ok: true });
  expect(timekeepingScenario.reviewedCorrection).toMatchObject({
    ok: true,
    value: {
      status: 'declined',
      reason: timekeepingScenario.correctionReason,
      submittedShift: { ...timekeepingScenario.shift, status: 'submitted' },
      proposedShift: timekeepingScenario.correctedShift,
      decisionHistory: [
        expect.objectContaining({
          eventType: 'requested',
          status: 'pending',
          reason: timekeepingScenario.correctionReason,
        }),
        expect.objectContaining({
          eventType: 'declined',
          status: 'declined',
          reason: timekeepingScenario.correctionDeclineReason,
        }),
      ],
    },
  });
});

Given('an employee has an assigned schedule', async ({ timekeepingScenario }) => {
  await timekeepingScenario.setUpEmployeeWithAssignedSchedule();
});

When('the employee reviews the schedule for a date range', async ({ timekeepingScenario }) => {
  await timekeepingScenario.reviewSchedule();
});

Then('the employee can see assigned shifts with their effective dates', async ({ timekeepingScenario }) => {
  expect(timekeepingScenario.reviewedSchedule).toMatchObject({
    ok: true,
    value: {
      shifts: [{
        ...timekeepingScenario.assignedShift,
      }],
    },
  });
});
Given('an administrator is reviewing a published shift with no completed time record', async ({ timekeepingScenario }) => {
  await timekeepingScenario.setUpAdministratorWithMissingClockOut();
});

When('the administrator records the missing clock-out issue with an explanation and selects correction as the next action', async ({ timekeepingScenario }) => {
  await timekeepingScenario.documentMissingClockOutForCorrection();
});

Then('the issue note identifies the worker and shift, preserves the explanation and selected action, and leaves the published shift unchanged', async ({ timekeepingScenario }) => {
  expect(timekeepingScenario.expectedExceptionShiftId).toEqual(expect.any(String));
  expect(timekeepingScenario.expectedExceptionEmployeePrincipalId).toEqual(expect.any(String));
  expect(timekeepingScenario.documentedTimeRecordException).toMatchObject({
    ok: true,
    value: {
      scheduleShiftId: timekeepingScenario.expectedExceptionShiftId,
      employeePrincipalId: timekeepingScenario.expectedExceptionEmployeePrincipalId,
      issue: 'missing_clock_out',
      description: timekeepingScenario.exceptionDescription,
      nextAction: 'correction',
    },
  });
  await expect(timekeepingScenario.isPublishedShiftUnchanged()).resolves.toBe(true);
});
Given('an administrator is reviewing two time records they have identified as a duplicate-punch pair', async ({ timekeepingScenario }) => {
  await timekeepingScenario.setUpAdministratorWithDuplicatePunchPair();
});

When('the administrator records a duplicate-punch note for both records with an explanation and selects review as the next action', async ({ timekeepingScenario }) => {
  await timekeepingScenario.documentDuplicatePunchPairForReview();
});

Then('the note identifies both records and their worker, preserves the explanation and selected action, and leaves both submitted records unchanged', async ({ timekeepingScenario }) => {
  expect(timekeepingScenario.expectedDuplicatePunchRecordIds).toHaveLength(2);
  expect(timekeepingScenario.documentedTimeRecordException).toMatchObject({
    ok: true,
    value: {
      issue: 'duplicate_punch',
      workedShiftIds: timekeepingScenario.expectedDuplicatePunchRecordIds,
      employeePrincipalId: timekeepingScenario.expectedExceptionEmployeePrincipalId,
      description: timekeepingScenario.duplicatePunchDescription,
      nextAction: 'review',
    },
  });
  await expect(timekeepingScenario.areDuplicatePunchRecordsUnchanged()).resolves.toBe(true);
});
Given(/^an administrator is reviewing a (.+) case$/, async ({ timekeepingScenario }, exception: string) => {
  await timekeepingScenario.setUpAdministratorForException(exception);
});

When(/^the administrator records the exception note with an explanation and selects (.+) as the next action$/, async ({ timekeepingScenario }, action: string) => {
  await timekeepingScenario.documentExceptionCase(action);
});

Then('the note identifies the affected worker and relevant records, preserves the explanation and selected action, and leaves source records unchanged', async ({ timekeepingScenario }) => {
  expect(timekeepingScenario.documentedExceptionCase).toMatchObject({
    ok: true,
    value: {
      issue: timekeepingScenario.expectedExceptionIssue,
      employeePrincipalId: timekeepingScenario.expectedExceptionEmployeePrincipalId,
      description: timekeepingScenario.exceptionCaseDescription,
      nextAction: timekeepingScenario.expectedExceptionAction,
    },
  });
  if (timekeepingScenario.expectedExceptionIssue === 'late_submitted_hours') {
    expect(timekeepingScenario.documentedExceptionCase).toMatchObject({
      value: { workedShiftId: timekeepingScenario.expectedWorkedShiftId },
    });
  } else {
    expect(timekeepingScenario.documentedExceptionCase).toMatchObject({
      value: { scheduleShiftId: timekeepingScenario.expectedExceptionShiftId },
    });
  }
  if (timekeepingScenario.expectedExceptionIssue === 'shift_differs_from_schedule') {
    expect(timekeepingScenario.documentedExceptionCase).toMatchObject({
      value: { workedShiftId: timekeepingScenario.expectedWorkedShiftId },
    });
  }
  await expect(timekeepingScenario.isExceptionCaseSourceUnchanged()).resolves.toBe(true);
});

Given('an employee has submitted worked hours for review', async ({ timekeepingScenario }) => {
  await timekeepingScenario.submitShiftsForReview();
});

When('an authorized approver records a decision on the submitted time record', async ({ timekeepingScenario }) => {
  await timekeepingScenario.recordSubmittedShiftReviews();
});

Then('the employee can see whether the record was approved or returned for correction', async ({ timekeepingScenario }) => {
  expect(timekeepingScenario.submittedShiftReviews).toMatchObject([
    { ok: true, value: { decision: 'approved' } },
    { ok: true, value: { decision: 'returned', reason: timekeepingScenario.shiftReturnReason } },
  ]);
  expect(timekeepingScenario.employeeShiftReviews).toEqual(timekeepingScenario.submittedShiftReviews);
  expect(timekeepingScenario.repeatedShiftReview).toEqual({ ok: false, error: { code: 'conflict' } });
  expect(timekeepingScenario.otherEmployeeShiftReview).toEqual({ ok: false, error: { code: 'not_found' } });
});

Given('an approver finds an error in a submitted time record', async ({ timekeepingScenario }) => {
  await timekeepingScenario.submitIncorrectShiftForReview();
});

When('the approver declines the record, stating the issue', async ({ timekeepingScenario }) => {
  await timekeepingScenario.declineIncorrectShift();
});

Then('the worker can see the decision, including the next correction step', async ({ timekeepingScenario }) => {
  expect(timekeepingScenario.declinedShiftReview).toMatchObject({
    ok: true,
    value: {
      decision: 'returned',
      reason: timekeepingScenario.shiftDeclineReason,
      nextAction: 'request_correction',
    },
  });
  await timekeepingScenario.followDeclinedShiftCorrectionStep();
  expect(timekeepingScenario.workerDeclinedShiftReview).toEqual(timekeepingScenario.declinedShiftReview);
  expect(timekeepingScenario.submittedFollowUpCorrection).toMatchObject({
    ok: true,
    value: { status: 'pending', proposedShift: timekeepingScenario.correctedShift },
  });
});

Given('a worker has overlapping shifts or a schedule that conflicts with approved time away', async ({ timekeepingScenario }) => {
  await timekeepingScenario.setUpConflictingSchedule();
});

When('an administrator reviews the schedule conflict', async ({ timekeepingScenario }) => {
  expect(await timekeepingScenario.reviewScheduleConflicts(false)).toEqual({ ok: false, error: { code: 'forbidden' } });
  await timekeepingScenario.reviewScheduleConflicts();
});

Then('the conflicting assignments are identifiable before the schedule is finalized', async ({ timekeepingScenario }) => {
  expect(timekeepingScenario.scheduleConflictReview).toEqual({
    ok: true,
    value: {
      conflicts: [
        { kind: 'overlapping_shifts', firstShiftIndex: 0, secondShiftIndex: 1 },
        { kind: 'approved_time_away', shiftIndex: 0, timeAwayReference: 'APPROVED-AWAY-101' },
        { kind: 'approved_time_away', shiftIndex: 1, timeAwayReference: 'APPROVED-AWAY-101' },
        { kind: 'approved_time_away', shiftIndex: 2, timeAwayReference: 'APPROVED-AWAY-101' },
      ],
    },
  });
});

Given('a time record requires approval; its assigned approver is unavailable', async ({ timekeepingScenario }) => {
  await timekeepingScenario.setUpUnavailableApprover();
});

When('an administrator reviews the pending approval', async ({ timekeepingScenario }) => {
  expect(await timekeepingScenario.readPendingApprovalRoute(false)).toEqual({ ok: false, error: { code: 'forbidden' } });
  await timekeepingScenario.readPendingApprovalRoute();
});

Then('the administrator can identify the pending item, including its configured reassignment or escalation route', async ({ timekeepingScenario }) => {
  expect(timekeepingScenario.pendingApprovalRouteReview).toEqual({
    ok: true,
    value: {
      ...timekeepingScenario.pendingApprovalRoute,
      status: 'pending',
      assignedApproverAvailability: 'unavailable',
      configuredAt: expect.any(Date),
    },
  });
  expect(await timekeepingScenario.finishRoutedApproval()).toMatchObject({ ok: true, value: { decision: 'approved' } });
  expect(await timekeepingScenario.readPendingApprovalRoute()).toEqual({ ok: false, error: { code: 'not_found' } });
});

Given('an employee wants time away on specified dates', async ({ timekeepingScenario }) => {
  await timekeepingScenario.setUpTimeAwayRequest();
});

When('the employee submits a request under the applicable policy', async ({ timekeepingScenario }) => {
  expect(await timekeepingScenario.submitTimeAwayRequest({ policyReference: 'UNKNOWN-POLICY' })).toEqual({
    ok: false, error: { code: 'conflict' },
  });
  expect(await timekeepingScenario.submitTimeAwayRequest({ endDate: '2026-01-19' })).toEqual({
    ok: false, error: { code: 'invalid_input' },
  });
  expect(await timekeepingScenario.submitTimeAwayRequest()).toEqual({ ok: true, value: expect.any(String) });
  expect(await timekeepingScenario.submitTimeAwayRequest({ endDate: '2026-01-23' })).toEqual({
    ok: false, error: { code: 'conflict' },
  });
});

Then('the employee can see the request status, including any decision or request for information', async ({ timekeepingScenario }) => {
  expect(await timekeepingScenario.readTimeAwayRequest(false)).toEqual({ ok: false, error: { code: 'not_found' } });
  expect(await timekeepingScenario.readTimeAwayRequest(true)).toEqual({
    ok: true,
    value: { ...timekeepingScenario.timeAwayRequest, id: expect.any(String), status: 'pending', submittedAt: expect.any(Date) },
  });
});

Given('a leave request is awaiting an authorized decision', async ({ timekeepingScenario }) => {
  await timekeepingScenario.setUpTimeAwayRequest();
  expect(await timekeepingScenario.submitTimeAwayRequest()).toMatchObject({ ok: true });
  expect(await timekeepingScenario.readTimeAwayRequest(true)).toMatchObject({ ok: true, value: { status: 'pending' } });
});

When('an authorized approver approves or declines the request', async ({ timekeepingScenario }) => {
  expect(await timekeepingScenario.decideTimeAwayRequest('approved', 'unprivileged')).toEqual({
    ok: false, error: { code: 'forbidden' },
  });
  expect(await timekeepingScenario.decideTimeAwayRequest('approved', 'requester')).toEqual({
    ok: false, error: { code: 'conflict' },
  });
  expect(await timekeepingScenario.decideTimeAwayRequest('approved')).toEqual({ ok: true, value: true });
  expect(await timekeepingScenario.decideTimeAwayRequest('declined')).toEqual({
    ok: false, error: { code: 'conflict' },
  });
});

Then('the worker can see the decision, including relevant dates', async ({ timekeepingScenario }) => {
  expect(await timekeepingScenario.readTimeAwayRequest(false)).toEqual({ ok: false, error: { code: 'not_found' } });
  expect(await timekeepingScenario.readTimeAwayRequest(true)).toEqual({
    ok: true,
    value: {
      ...timekeepingScenario.timeAwayRequest,
      id: expect.any(String),
      status: 'approved',
      submittedAt: expect.any(Date),
      decidedAt: expect.any(Date),
    },
  });
});

Given('an employee has received a decision denying requested time away', async ({ timekeepingScenario }) => {
  await timekeepingScenario.setUpTimeAwayRequest();
  expect(await timekeepingScenario.submitTimeAwayRequest()).toMatchObject({ ok: true });
  expect(await timekeepingScenario.decideTimeAwayRequest('declined', 'approver', timekeepingScenario.timeAwayDeclineReason))
    .toEqual({ ok: true, value: true });
});

When('the employee reviews the decision', async ({ timekeepingScenario }) => {
  expect(await timekeepingScenario.readTimeAwayRequest(false)).toEqual({ ok: false, error: { code: 'not_found' } });
  timekeepingScenario.timeAwayRequestReview = await timekeepingScenario.readTimeAwayRequest(true);
});

Then('the employee can see the decision, including any stated reason or next review route', async ({ timekeepingScenario }) => {
  expect(timekeepingScenario.timeAwayRequestReview).toEqual({
    ok: true,
    value: {
      ...timekeepingScenario.timeAwayRequest,
      id: expect.any(String),
      status: 'declined',
      submittedAt: expect.any(Date),
      decidedAt: expect.any(Date),
      decisionReason: timekeepingScenario.timeAwayDeclineReason,
    },
  });
});

Given('an employee needs to plan work or time away around a public holiday', async ({ timekeepingScenario }) => {
  await timekeepingScenario.setUpHolidayCalendar();
});

When('the employee reviews the applicable holiday calendar', async ({ timekeepingScenario }) => {
  expect(await timekeepingScenario.readHolidayCalendar(false)).toEqual({ ok: false, error: { code: 'forbidden' } });
  await timekeepingScenario.readHolidayCalendar();
});

Then("the employee can see which dates are marked as holidays, including whether those dates affect the employee's schedule", async ({ timekeepingScenario }) => {
  const holidays = timekeepingScenario.holidayCalendarEntries.slice(0, 3).map(({ date, label }, index) => ({
    date,
    label,
    affectsSchedule: index === 0,
  }));
  expect(timekeepingScenario.holidayCalendarReview).toEqual({
    ok: true,
    value: { ...timekeepingScenario.holidayCalendarRange, holidays },
  });
  expect(await timekeepingScenario.readHolidayCalendar(true, false)).toEqual({
    ok: true,
    value: {
      ...timekeepingScenario.holidayCalendarRange,
      holidays: holidays.map(holiday => ({ ...holiday, affectsSchedule: false })),
    },
  });
});

Given('an employee records a shift near a time-zone or daylight-saving transition', async ({ timekeepingScenario }) => {
  await timekeepingScenario.setUpShiftTimeReview();
});

When('the employee reviews the recorded shift', async ({ timekeepingScenario }) => {
  expect(await timekeepingScenario.readShiftTimes(false)).toEqual([
    { ok: false, error: { code: 'not_found' } },
    { ok: false, error: { code: 'not_found' } },
  ]);
  await timekeepingScenario.readShiftTimes();
});

Then('the displayed times, elapsed hours follow the confirmed organization policy', async ({ timekeepingScenario }) => {
  const display = { timeZone: 'America/New_York', elapsedMinutes: 60, unpaidBreakMinutes: 0 };
  expect(timekeepingScenario.shiftTimeReviews).toEqual([
    {
      ok: true,
      value: {
        ...display, workedShiftId: expect.any(String),
        start: { localDateTime: '2026-03-08T01:30:00.000', utcOffset: '-05:00' },
        end: { localDateTime: '2026-03-08T03:30:00.000', utcOffset: '-04:00' },
      },
    },
    {
      ok: true,
      value: {
        ...display, workedShiftId: expect.any(String),
        start: { localDateTime: '2026-11-01T01:30:00.000', utcOffset: '-04:00' },
        end: { localDateTime: '2026-11-01T01:30:00.000', utcOffset: '-05:00' },
      },
    },
  ]);
});

Given('approved time records are prepared for a pay period', async ({ timekeepingScenario }) => {
  await timekeepingScenario.setUpPayrollReconciliation();
});

When('payroll staff compare the prepared pay inputs with the approved records', async ({ timekeepingScenario }) => {
  expect(await timekeepingScenario.reconcilePayrollTime(false, false)).toEqual({ ok: false, error: { code: 'forbidden' } });
  expect(await timekeepingScenario.reconcilePayrollTime(false)).toMatchObject({
    ok: true,
    value: {
      status: 'needs_documentation',
      differences: [
        { approvedMilliseconds: 28_800_000, preparedMilliseconds: 30_600_000 },
        { approvedMilliseconds: null, preparedMilliseconds: 28_800_000 },
      ],
    },
  });
  expect(await timekeepingScenario.readPayrollReconciliation()).toEqual({ ok: false, error: { code: 'not_found' } });
  expect(await timekeepingScenario.reconcilePayrollTime(true)).toMatchObject({ ok: true });
});

Then('each difference is resolved or documented before payroll is finalized', async ({ timekeepingScenario }) => {
  const input = timekeepingScenario.payrollReconciliationInput;
  if (!input || !input.prepared[0] || !input.prepared[1]) throw new Error('Expected both prepared shifts');
  const [approved, returned] = input.prepared;
  expect(await timekeepingScenario.readPayrollReconciliation()).toEqual({
    ok: true,
    value: {
      ...input,
      status: 'documented',
      approved: [{ workedShiftId: approved.workedShiftId, workedMilliseconds: 28_800_000 }],
      differences: [
        {
          workedShiftId: approved.workedShiftId, approvedMilliseconds: 28_800_000,
          preparedMilliseconds: approved.workedMilliseconds, note: input.notes[0]?.note,
        },
        {
          workedShiftId: returned.workedShiftId, approvedMilliseconds: null,
          preparedMilliseconds: returned.workedMilliseconds, note: input.notes[1]?.note,
        },
      ],
    },
  });
  expect(await timekeepingScenario.reconcilePayrollTime(true)).toEqual({ ok: false, error: { code: 'conflict' } });
});

Given('a contractor identifies a missing or incorrect submitted time record', async ({ timekeepingScenario }) => {
  await timekeepingScenario.setUpContractorTimeEngagement();
  expect(await timekeepingScenario.submitContractorTime(timekeepingScenario.contractorTimeDates.incorrect, 420)).toEqual({ ok: true, value: true });
});

When('the contractor requests a correction under the engagement process', async ({ timekeepingScenario }) => {
  const { incorrect, missing } = timekeepingScenario.contractorTimeDates;
  expect(await timekeepingScenario.requestContractorTimeCorrection(incorrect, 450, 'Add the missed half hour', false)).toEqual({
    ok: false, error: { code: 'conflict' },
  });
  expect(await timekeepingScenario.requestContractorTimeCorrection('2026-01-09', 60, 'Outside the engagement')).toEqual({
    ok: false, error: { code: 'conflict' },
  });
  const first = await timekeepingScenario.requestContractorTimeCorrection(incorrect, 450, 'Add the missed half hour');
  const second = await timekeepingScenario.requestContractorTimeCorrection(missing, 60, 'Add the missing work date');
  if (!first.ok || !second.ok) throw new Error('Expected both contractor time correction requests');
  expect(first.value.status).toBe('pending');
  expect(second.value.status).toBe('pending');
  timekeepingScenario.contractorTimeCorrectionIds = [first.value.correctionId, second.value.correctionId];
});

Then('the contractor can see whether the correction was accepted or needs more information', async ({ timekeepingScenario }) => {
  const [accepted, needsInformation] = timekeepingScenario.contractorTimeCorrectionIds ?? [];
  if (!accepted || !needsInformation) throw new Error('Expected both contractor time correction requests');
  expect(await timekeepingScenario.decideContractorTimeCorrection(accepted, 'accepted', 'Verified against the work log', false)).toEqual({
    ok: false, error: { code: 'conflict' },
  });
  expect(await timekeepingScenario.decideContractorTimeCorrection(accepted, 'accepted', 'Verified against the work log')).toEqual({ ok: true, value: true });
  expect(await timekeepingScenario.decideContractorTimeCorrection(needsInformation, 'needs_more_information', 'Provide the work log for this date')).toEqual({ ok: true, value: true });
  expect(await timekeepingScenario.decideContractorTimeCorrection(accepted, 'needs_more_information', 'Retry cannot replace decision')).toEqual({
    ok: false, error: { code: 'conflict' },
  });
  expect(await timekeepingScenario.readContractorTimeCorrection(accepted, false)).toEqual({ ok: false, error: { code: 'not_found' } });
  expect(await timekeepingScenario.readContractorTimeCorrection(accepted)).toMatchObject({
    ok: true, value: {
      correctionId: accepted, workDate: timekeepingScenario.contractorTimeDates.incorrect, minutes: 450,
      status: 'accepted', decisionReason: 'Verified against the work log',
    },
  });
  expect(await timekeepingScenario.readContractorTimeCorrection(needsInformation)).toMatchObject({
    ok: true, value: {
      correctionId: needsInformation, workDate: timekeepingScenario.contractorTimeDates.missing, minutes: 60,
      status: 'needs_more_information', decisionReason: 'Provide the work log for this date',
    },
  });
});

Given("the contractor's agreement requires time reporting", async ({ timekeepingScenario }) => {
  await timekeepingScenario.setUpContractorTimeEngagement();
});

When('the contractor submits time for the agreed period', async ({ timekeepingScenario }) => {
  const workDate = timekeepingScenario.contractorTimeDates.incorrect;
  expect(await timekeepingScenario.submitContractorTime('2026-01-09', 420)).toEqual({ ok: false, error: { code: 'conflict' } });
  expect(await timekeepingScenario.submitContractorTime(workDate, 420, false)).toEqual({ ok: false, error: { code: 'conflict' } });
  expect(await timekeepingScenario.submitContractorTime(workDate, 420)).toEqual({ ok: true, value: true });
  expect(await timekeepingScenario.submitContractorTime(workDate, 430)).toEqual({ ok: false, error: { code: 'conflict' } });
});

Then('the contractor can see its review status, including any requested correction', async ({ timekeepingScenario }) => {
  const workDate = timekeepingScenario.contractorTimeDates.incorrect;
  const reason = 'Confirm the time spent on the afternoon work.';
  expect(await timekeepingScenario.readOwnContractorTimeRecord(workDate)).toEqual({
    ok: true, value: { engagementId: expect.any(String), workDate, minutes: 420, status: 'submitted' },
  });
  expect(await timekeepingScenario.reviewContractorTime(workDate, 'correction_requested', reason, false)).toEqual({
    ok: false, error: { code: 'conflict' },
  });
  expect(await timekeepingScenario.reviewContractorTime(workDate, 'correction_requested', reason)).toEqual({
    ok: true, value: true,
  });
  expect(await timekeepingScenario.reviewContractorTime(workDate, 'approved', 'Repeated review')).toEqual({
    ok: false, error: { code: 'conflict' },
  });
  expect(await timekeepingScenario.readOwnContractorTimeRecord(workDate, false)).toEqual({ ok: false, error: { code: 'not_found' } });
  expect(await timekeepingScenario.readOwnContractorTimeRecord(workDate)).toEqual({
    ok: true,
    value: { engagementId: expect.any(String), workDate, minutes: 420, status: 'correction_requested', reviewReason: reason },
  });
});

Given('a contractor has an agreed work schedule or availability window', async ({ timekeepingScenario }) => {
  expect(await timekeepingScenario.publishAgreedContractorSchedule()).toMatchObject({
    ok: true, value: { publishedShiftCount: 4 },
  });
});

When('the contractor reviews the current schedule', async ({ timekeepingScenario }) => {
  expect(await timekeepingScenario.readAgreedContractorSchedule(false)).toEqual({ ok: false, error: { code: 'forbidden' } });
  expect(await timekeepingScenario.readAgreedContractorSchedule()).toMatchObject({ ok: true });
});

Then('the contractor can see the applicable dates, including assigned work periods', async ({ timekeepingScenario }) => {
  expect(await timekeepingScenario.readAgreedContractorSchedule()).toEqual({
    ok: true,
    value: {
      shifts: timekeepingScenario.contractorAssignedPeriods.map(period => ({ id: expect.any(String), ...period })),
    },
  });
});
