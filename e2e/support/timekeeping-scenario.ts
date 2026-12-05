import { randomUUID } from 'node:crypto';
import { createDatabase, type Database } from '@wyatt/db';
import { migrateModule } from '@wyatt/db/migrate';
import type { ExecutionContext, Result } from '@wyatt/kernel';
import { withOrganization } from '@wyatt/db';
import type { ConfigureWorkedShiftApprovalRouteInput, DecideTimeAwayRequestInput, PublishScheduleInput, ReconcilePayrollTimeInput, ReviewScheduleConflictsInput, SubmitTimeAwayRequestInput } from '@wyatt/timekeeping';
import { organizationMigrations } from '@wyatt/organization/migrations';
import { createWyattApplication, type WyattApplication } from '@wyatt/service';
import { timekeepingMigrations } from '@wyatt/timekeeping/migrations';

export class TimekeepingScenario {
  private ownerDatabase?: Database;
  private database?: Database;
  private wyatt?: WyattApplication;
  private context?: ExecutionContext;
  private reviewerContext?: ExecutionContext;
  private correctionApproval?: Result<unknown>;
  private correctionDecline?: Result<unknown>;
  private correctionReviewedByApprover?: Result<unknown>;
  private created = false;
  private recorded?: Result<unknown>;
  private correctionRequest?: Result<unknown>;
  private correctionReview?: Result<unknown>;
  private reviewed?: Result<unknown>;
  private publication?: Result<unknown>;
  private affectedEmployeePrincipalId?: ExecutionContext['principal']['id'];
  private duplicatePunchWorkedShiftIds?: readonly [string, string];
  readonly duplicatePunchDescription = 'The same worked time was submitted twice.';
  private documentedException?: Result<unknown>;
  readonly exceptionDescription = 'No clock-out was recorded for the scheduled shift.';
  private exceptionCaseIssue?: string;
  private exceptionCaseAction?: string;
  private exceptionCaseWorkedShiftId?: string;
  readonly exceptionCaseDescription = 'The submitted hours need administrator attention.';
  async setUpAdministratorForException(exception: string): Promise<void> {
    await this.setUpAdministratorWithReviewedSchedule(['timekeeping.exception.document']);
    await this.publishReviewedSchedule();
    if (!this.publication?.ok || !this.affectedEmployeePrincipalId || !this.wyatt || !this.context) {
      throw new Error('Given steps must publish a schedule for the affected worker');
    }
    await this.reviewPublishedScheduleAsAffectedEmployee();
    const shifts = (this.reviewed?.ok ? (this.reviewed.value as { readonly shifts?: readonly { readonly id?: unknown }[] }).shifts : undefined);
    if (!shifts?.[0] || typeof shifts[0].id !== 'string') throw new Error('Given steps must establish a scheduled shift identifier');
    this.exceptionShiftId = shifts[0].id;
    const issues: Record<string, string> = {
      'late submitted hours': 'late_submitted_hours',
      'shift differs from schedule': 'shift_differs_from_schedule',
      'missing time record': 'missing_time_record',
    };
    this.exceptionCaseIssue = issues[exception];
    if (!this.exceptionCaseIssue) throw new Error(`Unsupported time-record exception: ${exception}`);
    if (exception !== 'missing time record') {
      const employeeContext: ExecutionContext = { ...this.context, principal: { id: this.affectedEmployeePrincipalId, kind: 'user', permissions: ['timekeeping.shift.record'] } };
      const recorded = await this.wyatt.modules.timekeeping.recordWorkedShift(employeeContext, this.shift);
      if (!recorded.ok) throw new Error('Given steps must submit a worked shift');
      this.exceptionCaseWorkedShiftId = recorded.value.id;
    }
  }

  async documentExceptionCase(action: string): Promise<void> {
    if (!this.wyatt || !this.context || !this.exceptionCaseIssue) throw new Error('Given steps must establish the exception case first');
    this.exceptionCaseAction = action;
    const input: Record<string, unknown> = {
      issue: this.exceptionCaseIssue,
      description: this.exceptionCaseDescription,
      nextAction: action,
    };
    if (this.exceptionCaseIssue === 'late_submitted_hours') input.workedShiftId = this.exceptionCaseWorkedShiftId;
    else input.scheduleShiftId = this.exceptionShiftId;
    if (this.exceptionCaseIssue === 'shift_differs_from_schedule') input.workedShiftId = this.exceptionCaseWorkedShiftId;
    this.documentedException = await this.wyatt.modules.timekeeping.documentTimeRecordException(this.context, input as never);
  }

  get documentedExceptionCase(): Result<unknown> | undefined { return this.documentedException; }
  get expectedExceptionIssue(): string | undefined { return this.exceptionCaseIssue; }
  get expectedExceptionAction(): string | undefined { return this.exceptionCaseAction; }
  get expectedWorkedShiftId(): string | undefined { return this.exceptionCaseWorkedShiftId; }

  async isExceptionCaseSourceUnchanged(): Promise<boolean> {
    return Boolean(this.exceptionShiftId && await this.isPublishedShiftUnchanged())
      && (!this.exceptionCaseWorkedShiftId || await this.areExceptionWorkedShiftValuesUnchanged());
  }

  private async areExceptionWorkedShiftValuesUnchanged(): Promise<boolean> {
    if (!this.database || !this.context || !this.exceptionCaseWorkedShiftId || !this.affectedEmployeePrincipalId) return false;
    const rows = await withOrganization(this.database, { organizationId: this.context.organizationId }, async (_transaction, client) =>
      (await client.query<{ id: string; employee_principal_id: string; started_at: string; ended_at: string; unpaid_break_minutes: number; status: string }>(
        `SELECT id, employee_principal_id, started_at, ended_at, unpaid_break_minutes, status FROM timekeeping.worked_shifts WHERE organization_id=$1::uuid AND id=$2::uuid`,
        [this.context!.organizationId, this.exceptionCaseWorkedShiftId],
      )).rows);
    const row = rows[0];
    return rows.length === 1 && row?.employee_principal_id === this.affectedEmployeePrincipalId
      && row.started_at === this.shift.startedAt && row.ended_at === this.shift.endedAt
      && row.unpaid_break_minutes === this.shift.unpaidBreakMinutes && row.status === 'submitted';
  }
  payrollReconciliationInput?: ReconcilePayrollTimeInput;

  async setUpPayrollReconciliation() {
    await this.submitShiftsForReview();
    await this.recordSubmittedShiftReviews();
    const [approvedShift, returnedShift] = this.submittedShiftIds;
    if (!approvedShift || !returnedShift || !this.submittedShiftReviews.every(review => review.ok)) {
      throw new Error('Expected one approved shift and one returned shift');
    }
    this.payrollReconciliationInput = {
      reconciliationReference: 'PAYROLL-TIME-201',
      periodStart: '2026-01-13',
      periodEnd: '2026-01-14',
      prepared: [
        { workedShiftId: approvedShift, workedMilliseconds: 30_600_000 },
        { workedShiftId: returnedShift, workedMilliseconds: 28_800_000 },
      ],
      notes: [
        { workedShiftId: approvedShift, note: 'Prepared input included the unpaid break' },
        { workedShiftId: returnedShift, note: 'Returned shift requires correction before approval' },
      ],
    };
  }

  async reconcilePayrollTime(documented: boolean, authorized = true) {
    const { wyatt, context, payrollReconciliationInput } = this;
    if (!wyatt || !context || !payrollReconciliationInput) throw new Error('Expected prepared payroll time');
    return wyatt.modules.timekeeping.reconcilePayrollTime(authorized ? {
      ...context,
      principal: { ...context.principal, permissions: ['timekeeping.payroll_reconciliation.perform'] },
    } : context, { ...payrollReconciliationInput, notes: documented ? payrollReconciliationInput.notes : [] });
  }

  async readPayrollReconciliation() {
    const { wyatt, context, payrollReconciliationInput } = this;
    if (!wyatt || !context || !payrollReconciliationInput) throw new Error('Expected prepared payroll time');
    return wyatt.modules.timekeeping.getPayrollTimeReconciliation({
      ...context,
      principal: { ...context.principal, permissions: ['timekeeping.payroll_reconciliation.read'] },
    }, { reconciliationReference: payrollReconciliationInput.reconciliationReference });
  }

  private transitionShiftIds: string[] = [];
  shiftTimeReviews: Result<unknown>[] = [];

  async setUpShiftTimeReview() {
    await this.setUpEmployee(['timekeeping.shift.record', 'timekeeping.shift.time.read.own']);
    const { wyatt, context } = this;
    if (!wyatt || !context) throw new Error('Expected a worker for the shift time review');
    const administrator = {
      ...context,
      principal: {
        id: randomUUID() as ExecutionContext['principal']['id'],
        kind: 'user' as const,
        permissions: ['timekeeping.shift.display_policy.confirm'],
      },
    };
    const policy = await wyatt.modules.timekeeping.confirmShiftDisplayPolicy(administrator, { timeZone: 'America/New_York' });
    if (!policy.ok) throw new Error('Expected the organization display policy to be confirmed');
    for (const shift of [
      { startedAt: '2026-03-08T06:30:00Z', endedAt: '2026-03-08T07:30:00Z' },
      { startedAt: '2026-11-01T05:30:00Z', endedAt: '2026-11-01T06:30:00Z' },
    ]) {
      const recorded = await wyatt.modules.timekeeping.recordWorkedShift(context, shift);
      if (!recorded.ok) throw new Error('Expected the transition shift to be recorded');
      this.transitionShiftIds.push(recorded.value.id);
    }
  }

  async readShiftTimes(owner = true) {
    const { wyatt, context, transitionShiftIds } = this;
    if (!wyatt || !context || !transitionShiftIds.length) throw new Error('Expected recorded transition shifts');
    const actor = owner ? context : {
      ...context,
      principal: { ...context.principal, id: randomUUID() as ExecutionContext['principal']['id'] },
    };
    const reviews = await Promise.all(transitionShiftIds.map(workedShiftId =>
      wyatt.modules.timekeeping.getOwnWorkedShiftTime(actor, { workedShiftId }),
    ));
    if (owner) this.shiftTimeReviews = reviews;
    return reviews;
  }

  readonly holidayCalendarRange = { startDate: '2026-01-13', endDate: '2026-01-19' };
  readonly holidayCalendarEntries = [
    { date: '2026-01-14', label: 'Scheduled-work holiday', affectsScheduledWork: true },
    { date: '2026-01-15', label: 'Observance without schedule changes', affectsScheduledWork: false },
    { date: '2026-01-19', label: 'Holiday on an unscheduled date', affectsScheduledWork: true },
    { date: '2026-01-20', label: 'Holiday outside review dates', affectsScheduledWork: true },
  ];
  holidayCalendarReview?: Result<unknown>;

  async setUpHolidayCalendar() {
    await this.setUpAdministratorWithReviewedSchedule(['timekeeping.holiday.record']);
    await this.publishReviewedSchedule();
    const { wyatt, context } = this;
    if (!wyatt || !context || !this.publication?.ok) throw new Error('Expected a published employee schedule');
    for (const holiday of this.holidayCalendarEntries) {
      const result = await wyatt.modules.timekeeping.recordPublicHoliday(context, holiday);
      if (!result.ok) throw new Error('Expected the organization holiday calendar to be recorded');
    }
  }

  async readHolidayCalendar(authorized = true, scheduledEmployee = true) {
    const { wyatt, context, affectedEmployeePrincipalId } = this;
    if (!wyatt || !context || !affectedEmployeePrincipalId) throw new Error('Expected a holiday calendar and employee schedule');
    const result = await wyatt.modules.timekeeping.getOwnHolidayCalendar({
      ...context,
      principal: {
        id: scheduledEmployee ? affectedEmployeePrincipalId : randomUUID() as ExecutionContext['principal']['id'],
        kind: 'user',
        permissions: authorized ? ['timekeeping.holiday.read.own'] : ['timekeeping.schedule.read.own'],
      },
    }, this.holidayCalendarRange);
    if (authorized && scheduledEmployee) this.holidayCalendarReview = result;
    return result;
  }

  readonly timeAwayRequest: SubmitTimeAwayRequestInput = {
    requestReference: 'LEAVE-201',
    policyReference: 'ORGANIZATION-LEAVE-POLICY',
    startDate: '2026-01-20',
    endDate: '2026-01-22',
  };
  private timeAwayRequestId?: string;
  timeAwayRequestReview?: Result<unknown>;
  readonly timeAwayDeclineReason = 'Coverage is unavailable for the requested dates';

  async setUpTimeAwayRequest() {
    await this.setUpEmployee(['timekeeping.time_away.submit.own', 'timekeeping.time_away.read.own']);
    const { wyatt, context } = this;
    if (!wyatt || !context) throw new Error('Expected a time-away requester');
    const registered = await wyatt.modules.timekeeping.registerTimeAwayPolicy({
      ...context,
      principal: {
        id: randomUUID() as ExecutionContext['principal']['id'],
        kind: 'user',
        permissions: ['timekeeping.time_away.policy.register'],
      },
    }, { policyReference: this.timeAwayRequest.policyReference });
    if (!registered.ok) throw new Error('Expected the organization policy to be registered');
  }

  async submitTimeAwayRequest(overrides: Partial<SubmitTimeAwayRequestInput> = {}) {
    const { wyatt, context } = this;
    if (!wyatt || !context) throw new Error('Expected a time-away requester');
    const result = await wyatt.modules.timekeeping.submitTimeAwayRequest(context, { ...this.timeAwayRequest, ...overrides });
    if (result.ok) this.timeAwayRequestId = result.value;
    return result;
  }

  async decideTimeAwayRequest(
    decision: DecideTimeAwayRequestInput['decision'],
    actor: 'approver' | 'requester' | 'unprivileged' = 'approver',
    reason?: string,
  ) {
    const { wyatt, context, timeAwayRequestId } = this;
    if (!wyatt || !context || !timeAwayRequestId) throw new Error('Expected a submitted time-away request');
    return wyatt.modules.timekeeping.decideTimeAwayRequest({
      ...context,
      principal: {
        ...context.principal,
        id: actor === 'requester' ? context.principal.id : randomUUID() as ExecutionContext['principal']['id'],
        permissions: actor === 'unprivileged' ? [] : ['timekeeping.time_away.decide'],
      },
    }, { requestId: timeAwayRequestId, decision, reason });
  }

  async readTimeAwayRequest(owner: boolean) {
    const { wyatt, context, timeAwayRequestId } = this;
    if (!wyatt || !context || !timeAwayRequestId) throw new Error('Expected a submitted time-away request');
    return wyatt.modules.timekeeping.getOwnTimeAwayRequest(owner ? context : {
      ...context,
      principal: { ...context.principal, id: randomUUID() as ExecutionContext['principal']['id'] },
    }, { requestId: timeAwayRequestId });
  }

  pendingApprovalRoute?: ConfigureWorkedShiftApprovalRouteInput;
  pendingApprovalRouteReview?: Result<unknown>;

  async setUpUnavailableApprover() {
    await this.setUpEmployee();
    const { wyatt, context } = this;
    if (!wyatt || !context) throw new Error('Expected a worker submitting time');
    const shift = await wyatt.modules.timekeeping.recordWorkedShift(context, this.shift);
    if (!shift.ok) throw new Error('Expected a submitted worked shift');
    this.pendingApprovalRoute = {
      workedShiftId: shift.value.id,
      assignedApproverPrincipalId: randomUUID(),
      route: { kind: 'escalation', targetPrincipalId: randomUUID() },
    };
    const configured = await wyatt.modules.timekeeping.configureWorkedShiftApprovalRoute({
      ...context,
      principal: {
        id: randomUUID() as ExecutionContext['principal']['id'],
        kind: 'user',
        permissions: ['timekeeping.shift.approval_route.configure'],
      },
    }, this.pendingApprovalRoute);
    if (!configured.ok) throw new Error('Expected the organization route to be configured');
  }

  async readPendingApprovalRoute(authorized = true) {
    const { wyatt, context, pendingApprovalRoute } = this;
    if (!wyatt || !context || !pendingApprovalRoute) throw new Error('Expected a configured pending approval');
    const result = await wyatt.modules.timekeeping.getPendingWorkedShiftApprovalRoute(authorized ? {
      ...context,
      principal: { ...context.principal, permissions: ['timekeeping.shift.approval_route.read'] },
    } : context, { workedShiftId: pendingApprovalRoute.workedShiftId });
    if (authorized) this.pendingApprovalRouteReview = result;
    return result;
  }

  async finishRoutedApproval() {
    const { wyatt, context, pendingApprovalRoute } = this;
    if (!wyatt || !context || !pendingApprovalRoute) throw new Error('Expected a configured pending approval');
    return wyatt.modules.timekeeping.reviewWorkedShift({
      ...context,
      principal: {
        id: pendingApprovalRoute.route.targetPrincipalId as ExecutionContext['principal']['id'],
        kind: 'user',
        permissions: ['timekeeping.shift.review'],
      },
    }, { workedShiftId: pendingApprovalRoute.workedShiftId, decision: 'approved' });
  }

  private scheduleConflictInput?: ReviewScheduleConflictsInput;
  scheduleConflictReview?: Result<unknown>;

  async setUpConflictingSchedule() {
    await this.setUpEmployee(['timekeeping.schedule.review_conflicts']);
    const { context } = this;
    if (!context) throw new Error('Expected a schedule reviewer');
    const first = {
      employeePrincipalId: context.principal.id,
      label: 'Overnight assignment',
      startsAtLocalTime: '22:00',
      endsAtLocalTime: '03:00',
      effectiveFrom: '2026-01-14',
      effectiveThrough: '2026-01-14',
    };
    const second = {
      ...first, label: 'Early assignment', startsAtLocalTime: '02:00', endsAtLocalTime: '06:00',
      effectiveFrom: '2026-01-15', effectiveThrough: '2026-01-15',
    };
    this.scheduleConflictInput = {
      shifts: [
        first,
        second,
        { ...second, label: 'Adjacent assignment', startsAtLocalTime: '06:00', endsAtLocalTime: '10:00' },
        { ...second, employeePrincipalId: randomUUID() as ExecutionContext['principal']['id'] },
      ],
      approvedTimeAway: [{
        employeePrincipalId: context.principal.id, reference: 'APPROVED-AWAY-101',
        startDate: '2026-01-15', endDate: '2026-01-15',
      }],
    };
  }

  async reviewScheduleConflicts(authorized = true) {
    const { wyatt, context, scheduleConflictInput } = this;
    if (!wyatt || !context || !scheduleConflictInput) throw new Error('Expected a draft schedule');
    const result = await wyatt.modules.timekeeping.reviewScheduleConflicts(authorized ? context : {
      ...context,
      principal: { ...context.principal, permissions: ['timekeeping.schedule.publish'] },
    }, scheduleConflictInput);
    if (authorized) this.scheduleConflictReview = result;
    return result;
  }

  private scheduleInput?: PublishScheduleInput;
  readonly shift = {
    startedAt: '2026-01-14T09:00:00.000Z',
    endedAt: '2026-01-14T17:30:00.000Z',
    unpaidBreakMinutes: 30,
  };
  readonly correctedShift = {
    startedAt: '2026-01-14T08:45:00.000Z',
    endedAt: '2026-01-14T17:45:00.000Z',
    unpaidBreakMinutes: 45,
  };
  readonly correctionReason = 'The submitted start and end times do not match the employee time record.';
  readonly correctionDeclineReason = 'The submitted shift values cannot be confirmed from the available time record.';
  readonly scheduleRange = { startDate: '2026-01-14', endDate: '2026-01-15' };
  readonly assignedShift = {
    label: 'Opening shift',
    startsAtLocalTime: '09:00',
    endsAtLocalTime: '17:00',
    effectiveFrom: '2026-01-12',
    effectiveThrough: '2026-01-16',
  };

  private submittedShiftIds: string[] = [];
  readonly shiftReturnReason = 'Correct the unpaid break before resubmitting.';
  submittedShiftReviews: Result<unknown>[] = [];
  employeeShiftReviews: Result<unknown>[] = [];
  otherEmployeeShiftReview?: Result<unknown>;
  repeatedShiftReview?: Result<unknown>;

  async submitShiftsForReview(): Promise<void> {
    await this.setUpEmployee(['timekeeping.shift.record', 'timekeeping.shift.review.read.own']);
    const { wyatt, context } = this;
    if (!wyatt || !context) throw new Error('Given steps must establish an employee');
    for (const shift of [this.shift, { ...this.shift, startedAt: '2026-01-13T09:00:00.000Z', endedAt: '2026-01-13T17:30:00.000Z' }]) {
      const result = await wyatt.modules.timekeeping.recordWorkedShift(context, shift);
      if (!result.ok) throw new Error(`Worked hours were not submitted: ${result.error.code}`);
      this.submittedShiftIds.push(result.value.id);
    }
  }

  async recordSubmittedShiftReviews(): Promise<void> {
    const { wyatt, context } = this;
    const [approvedShiftId, returnedShiftId] = this.submittedShiftIds;
    if (!wyatt || !context || !approvedShiftId || !returnedShiftId) throw new Error('Given steps must submit both shifts');
    const reviewer = {
      ...context,
      principal: {
        id: randomUUID() as ExecutionContext['principal']['id'],
        kind: 'user' as const,
        permissions: ['timekeeping.shift.review'],
      },
    };
    this.submittedShiftReviews = [
      await wyatt.modules.timekeeping.reviewWorkedShift(reviewer, { workedShiftId: approvedShiftId, decision: 'approved' }),
      await wyatt.modules.timekeeping.reviewWorkedShift(reviewer, {
        workedShiftId: returnedShiftId,
        decision: 'returned',
        reason: this.shiftReturnReason,
      }),
    ];
    this.repeatedShiftReview = await wyatt.modules.timekeeping.reviewWorkedShift(reviewer, {
      workedShiftId: returnedShiftId,
      decision: 'approved',
    });
    this.employeeShiftReviews = await Promise.all(this.submittedShiftIds.map((workedShiftId) =>
      wyatt.modules.timekeeping.getOwnWorkedShiftReview(context, { workedShiftId }),
    ));
    this.otherEmployeeShiftReview = await wyatt.modules.timekeeping.getOwnWorkedShiftReview({
      ...context,
      principal: { ...context.principal, id: reviewer.principal.id },
    }, { workedShiftId: returnedShiftId });
  }

  readonly shiftDeclineReason = 'The end time on the submitted record needs correction.';
  private declinedShiftId?: string;
  declinedShiftReview?: Result<unknown>;
  workerDeclinedShiftReview?: Result<unknown>;
  submittedFollowUpCorrection?: Result<unknown>;

  async submitIncorrectShiftForReview(): Promise<void> {
    await this.setUpEmployee([
      'timekeeping.shift.record',
      'timekeeping.shift.review.read.own',
      'timekeeping.shift.correction.request.own',
    ]);
    const { wyatt, context } = this;
    if (!wyatt || !context) throw new Error('Given steps must establish an employee');
    const result = await wyatt.modules.timekeeping.recordWorkedShift(context, this.shift);
    if (!result.ok) throw new Error(`Incorrect shift was not submitted: ${result.error.code}`);
    this.declinedShiftId = result.value.id;
  }

  async declineIncorrectShift(): Promise<void> {
    const { wyatt, context, declinedShiftId } = this;
    if (!wyatt || !context || !declinedShiftId) throw new Error('Given steps must submit the incorrect shift');
    this.declinedShiftReview = await wyatt.modules.timekeeping.reviewWorkedShift({
      ...context,
      principal: {
        id: randomUUID() as ExecutionContext['principal']['id'],
        kind: 'user',
        permissions: ['timekeeping.shift.review'],
      },
    }, {
      workedShiftId: declinedShiftId, decision: 'returned', reason: this.shiftDeclineReason,
    });
  }

  async followDeclinedShiftCorrectionStep(): Promise<void> {
    const { wyatt, context, declinedShiftId } = this;
    if (!wyatt || !context || !declinedShiftId) throw new Error('Given steps must submit the incorrect shift');
    const review = await wyatt.modules.timekeeping.getOwnWorkedShiftReview(context, { workedShiftId: declinedShiftId });
    this.workerDeclinedShiftReview = review;
    if (!review.ok || review.value.decision !== 'returned' || review.value.nextAction !== 'request_correction') {
      throw new Error('The worker must receive the correction step for the returned shift');
    }
    this.submittedFollowUpCorrection = await wyatt.modules.timekeeping.requestWorkedShiftCorrection(context, {
      workedShiftId: review.value.workedShiftId,
      ...this.correctedShift,
      reason: review.value.reason,
    });
  }

  async setUpEmployee(permissions: readonly string[] = ['timekeeping.shift.record']): Promise<void> {
    const ownerUrl = process.env.DATABASE_OWNER_URL;
    const appUrl = process.env.DATABASE_APP_URL;
    if (!ownerUrl || !appUrl) throw new Error('DATABASE_OWNER_URL and DATABASE_APP_URL are required for timekeeping scenarios');
    await migrateModule(ownerUrl, 'organization', organizationMigrations);
    await migrateModule(ownerUrl, 'timekeeping', timekeepingMigrations);
    this.ownerDatabase = createDatabase(ownerUrl);
    this.database = createDatabase(appUrl);
    this.wyatt = createWyattApplication({ database: this.database, organizationBaseDomain: 'example.test' });
    const creator = {
      id: randomUUID() as ExecutionContext['principal']['id'],
      kind: 'user' as const,
      permissions: ['organization.create'],
    };
    const workspace = await this.wyatt.bootstrap.organization.createWorkspace(creator, {
      name: 'Timekeeping Workspace',
      primaryOperatingJurisdiction: 'United States',
    });
    if (!workspace.ok) throw new Error('Given step must create the timekeeping organization');
    this.created = true;
    this.context = {
      organizationId: workspace.value.id,
      principal: {
        id: randomUUID() as ExecutionContext['principal']['id'],
        kind: 'user',
        permissions,
      },
      now: new Date('2026-01-15T00:00:00.000Z'),
    };
  }

  async setUpEmployeeWithAssignedSchedule(): Promise<void> {
    await this.setUpEmployee(['timekeeping.schedule.read.own']);
    const ownerDatabase = this.ownerDatabase;
    const context = this.context;
    if (!ownerDatabase || !context) throw new Error('Given steps must establish an employee schedule context first');
    await withOrganization(ownerDatabase, { organizationId: context.organizationId }, async (_transaction, client) => {
      await client.query(
        `INSERT INTO timekeeping.published_shifts (
          organization_id, id, employee_principal_id, label, starts_at_local_time,
          ends_at_local_time, effective_from, effective_through, status
        ) VALUES ($1::uuid, $2::uuid, $3, $4, $5, $6, $7::date, $8::date, 'published')`,
        [
          context.organizationId,
          randomUUID(),
          context.principal.id,
          this.assignedShift.label,
          this.assignedShift.startsAtLocalTime,
          this.assignedShift.endsAtLocalTime,
          this.assignedShift.effectiveFrom,
          this.assignedShift.effectiveThrough,
        ],
      );
    });
  }

  async setUpAdministratorWithReviewedSchedule(additionalPermissions: readonly string[] = []): Promise<void> {
    await this.setUpEmployee(['timekeeping.schedule.publish', ...additionalPermissions]);
    this.affectedEmployeePrincipalId = randomUUID() as ExecutionContext['principal']['id'];
    this.scheduleInput = {
      shifts: [{
        employeePrincipalId: this.affectedEmployeePrincipalId,
        ...this.assignedShift,
      }],
    };
  }

  async publishReviewedSchedule(): Promise<void> {
    if (!this.wyatt || !this.context || !this.scheduleInput) {
      throw new Error('Given steps must establish a reviewed schedule and publishing administrator first');
    }
    this.publication = await this.wyatt.modules.timekeeping.publishSchedule(this.context, this.scheduleInput);
  }

  async reviewPublishedScheduleAsAffectedEmployee(): Promise<void> {
    if (!this.wyatt || !this.context || !this.affectedEmployeePrincipalId) {
      throw new Error('Given steps must establish a published schedule and affected employee first');
    }
    this.reviewed = await this.wyatt.modules.timekeeping.getOwnSchedule({
      ...this.context,
      principal: {
        id: this.affectedEmployeePrincipalId,
        kind: 'user',
        permissions: ['timekeeping.schedule.read.own'],
      },
    }, this.scheduleRange);
  }

  async recordWorkedShift(): Promise<void> {
    if (!this.wyatt || !this.context) throw new Error('Given steps must establish an employee timekeeping context first');
    this.recorded = await this.wyatt.modules.timekeeping.recordWorkedShift(this.context, this.shift);
  }
  async setUpEmployeeWithIncorrectShift(): Promise<void> {
    await this.setUpEmployee([
      'timekeeping.shift.record',
      'timekeeping.shift.correction.request.own',
      'timekeeping.shift.correction.read.own',
    ]);
    await this.recordWorkedShift();
  }

  async requestWorkedShiftCorrection(): Promise<void> {
    if (!this.wyatt || !this.context || !this.recorded?.ok) {
      throw new Error('Given steps must submit a time record before the employee can request a correction');
    }
    const shift = this.recorded.value as { readonly id?: unknown };
    if (typeof shift.id !== 'string') throw new Error('The submitted time record must have an identifier');
    this.correctionRequest = await this.wyatt.modules.timekeeping.requestWorkedShiftCorrection(this.context, {
      workedShiftId: shift.id,
      ...this.correctedShift,
      reason: this.correctionReason,
    });
  }

  async setUpEmployeeWithPendingCorrection(): Promise<void> {
    await this.setUpEmployeeWithIncorrectShift();
    await this.requestWorkedShiftCorrection();
    if (!this.context) throw new Error('Given steps must establish the employee organization first');
    this.reviewerContext = {
      ...this.context,
      principal: {
        id: randomUUID() as ExecutionContext['principal']['id'],
        kind: 'user',
        permissions: [
          'timekeeping.shift.correction.review',
          'timekeeping.shift.correction.approve',
          'timekeeping.shift.correction.decline',
        ],
      },
    };
  }

  async reviewPendingCorrectionAsApprover(): Promise<void> {
    if (!this.wyatt || !this.reviewerContext || !this.correctionRequest?.ok) {
      throw new Error('Given steps must create a pending time correction and authorized approver first');
    }
    const request = this.correctionRequest.value as { readonly id?: unknown };
    if (typeof request.id !== 'string') throw new Error('The correction request must have an identifier');
    this.correctionReviewedByApprover = await this.wyatt.modules.timekeeping.getPendingWorkedShiftCorrection(
      this.reviewerContext,
      { correctionRequestId: request.id },
    );
  }

  async approvePendingCorrectionAsApprover(): Promise<void> {
    if (!this.wyatt || !this.reviewerContext || !this.correctionRequest?.ok) {
      throw new Error('Given steps must create a pending time correction and authorized approver first');
    }
    const request = this.correctionRequest.value as { readonly id?: unknown };
    if (typeof request.id !== 'string') throw new Error('The correction request must have an identifier');
    this.correctionApproval = await this.wyatt.modules.timekeeping.approveWorkedShiftCorrection(
      this.reviewerContext,
      { correctionRequestId: request.id },
    );
  }

  async declinePendingCorrectionAsApprover(): Promise<void> {
    if (!this.wyatt || !this.reviewerContext || !this.correctionRequest?.ok) {
      throw new Error('Given steps must create a pending time correction and authorized approver first');
    }
    const request = this.correctionRequest.value as { readonly id?: unknown };
    if (typeof request.id !== 'string') throw new Error('The correction request must have an identifier');
    this.correctionDecline = await this.wyatt.modules.timekeeping.declineWorkedShiftCorrection(
      this.reviewerContext,
      {
        correctionRequestId: request.id,
        reason: this.correctionDeclineReason,
      },
    );
  }

  async reviewApprovedCorrectionAsEmployee(): Promise<void> {
    if (!this.wyatt || !this.context || !this.correctionRequest?.ok) {
      throw new Error('Given steps must establish an employee and approved correction first');
    }
    const request = this.correctionRequest.value as { readonly id?: unknown };
    if (typeof request.id !== 'string') throw new Error('The correction request must have an identifier');
    this.correctionReview = await this.wyatt.modules.timekeeping.getOwnWorkedShiftCorrection(this.context, {
      correctionRequestId: request.id,
    });
  }

  async reviewDeclinedCorrectionAsEmployee(): Promise<void> {
    if (!this.wyatt || !this.context || !this.correctionRequest?.ok) {
      throw new Error('Given steps must establish an employee and declined correction first');
    }
    const request = this.correctionRequest.value as { readonly id?: unknown };
    if (typeof request.id !== 'string') throw new Error('The correction request must have an identifier');
    this.correctionReview = await this.wyatt.modules.timekeeping.getOwnWorkedShiftCorrection(this.context, {
      correctionRequestId: request.id,
    });
  }

  get reviewedCorrectionAsApprover(): Result<unknown> | undefined {
    return this.correctionReviewedByApprover;
  }

  get correctionApprovalResult(): Result<unknown> | undefined {
    return this.correctionApproval;
  }

  get correctionDeclineResult(): Result<unknown> | undefined {
    return this.correctionDecline;
  }

  get approvedCorrectionForEmployee(): Result<unknown> | undefined {
    return this.correctionReview;
  }

  async reviewShiftCorrection(): Promise<void> {
    if (!this.wyatt || !this.context || !this.correctionRequest?.ok) {
      throw new Error('When steps must request a time correction before the employee can review it');
    }
    const request = this.correctionRequest.value as { readonly id?: unknown };
    if (typeof request.id !== 'string') throw new Error('The correction request must have an identifier');
    this.correctionReview = await this.wyatt.modules.timekeeping.getOwnWorkedShiftCorrection(this.context, {
      correctionRequestId: request.id,
    });
  }

  get reviewedCorrection(): Result<unknown> | undefined {
    return this.correctionReview;
  }

  async reviewSchedule(): Promise<void> {
    if (!this.wyatt || !this.context) throw new Error('Given steps must establish an employee schedule context first');
    this.reviewed = await this.wyatt.modules.timekeeping.getOwnSchedule(this.context, this.scheduleRange);
  }

  get recordedShift(): Result<unknown> | undefined {
    return this.recorded;
  }

  get reviewedSchedule(): Result<unknown> | undefined {
    return this.reviewed;
  }


  get publicationResult(): Result<unknown> | undefined {
    return this.publication;
  }
  async setUpAdministratorWithMissingClockOut(): Promise<void> {
    await this.setUpAdministratorWithReviewedSchedule(['timekeeping.exception.document']);
    await this.publishReviewedSchedule();
    if (!this.publication?.ok) throw new Error('Given steps must publish the scheduled shift');
    await this.reviewPublishedScheduleAsAffectedEmployee();
    if (!this.reviewed?.ok) throw new Error('Given steps must expose the published shift to its assigned employee');
    const shifts = (this.reviewed.value as { readonly shifts?: readonly { readonly id?: unknown }[] }).shifts;
    const shift = shifts?.[0];
    if (!shift || typeof shift.id !== 'string') throw new Error('Given steps must establish a published shift identifier');
    this.exceptionShiftId = shift.id;
  }

  async documentMissingClockOutForCorrection(): Promise<void> {
    if (!this.wyatt || !this.context || !this.exceptionShiftId) {
      throw new Error('Given steps must establish a published shift and administrator first');
    }
    this.documentedException = await this.wyatt.modules.timekeeping.documentTimeRecordException(this.context, {
      scheduleShiftId: this.exceptionShiftId,
      issue: 'missing_clock_out',
      description: this.exceptionDescription,
      nextAction: 'correction',
    });
  }

  async isPublishedShiftUnchanged(): Promise<boolean> {
    if (!this.exceptionShiftId || !this.affectedEmployeePrincipalId) {
      throw new Error('Then steps must establish a published shift first');
    }
    await this.reviewPublishedScheduleAsAffectedEmployee();
    if (!this.reviewed?.ok) return false;
    const shifts = (this.reviewed.value as {
      readonly shifts?: readonly {
        readonly id?: unknown;
        readonly label?: unknown;
        readonly startsAtLocalTime?: unknown;
        readonly endsAtLocalTime?: unknown;
        readonly effectiveFrom?: unknown;
        readonly effectiveThrough?: unknown;
      }[];
    }).shifts;
    const shift = shifts?.[0];
    return shifts?.length === 1
      && shift?.id === this.exceptionShiftId
      && shift.label === this.assignedShift.label
      && shift.startsAtLocalTime === this.assignedShift.startsAtLocalTime
      && shift.endsAtLocalTime === this.assignedShift.endsAtLocalTime
      && shift.effectiveFrom === this.assignedShift.effectiveFrom
      && shift.effectiveThrough === this.assignedShift.effectiveThrough;
  }

  get documentedTimeRecordException(): Result<unknown> | undefined {
    return this.documentedException;
  }
  get expectedExceptionShiftId(): string | undefined {
    return this.exceptionShiftId;
  }

  get expectedExceptionEmployeePrincipalId(): ExecutionContext['principal']['id'] | undefined {
    return this.affectedEmployeePrincipalId;
  }
  async setUpAdministratorWithDuplicatePunchPair(): Promise<void> {
    await this.setUpEmployee(['timekeeping.exception.document']);
    if (!this.wyatt || !this.context) throw new Error('Given steps must establish an administrator and organization first');
    const employeePrincipalId = randomUUID() as ExecutionContext['principal']['id'];
    this.affectedEmployeePrincipalId = employeePrincipalId;
    const employeeContext: ExecutionContext = {
      ...this.context,
      principal: { id: employeePrincipalId, kind: 'user', permissions: ['timekeeping.shift.record'] },
    };
    const first = await this.wyatt.modules.timekeeping.recordWorkedShift(employeeContext, this.shift);
    const second = await this.wyatt.modules.timekeeping.recordWorkedShift(employeeContext, this.shift);
    if (!first.ok || !second.ok) throw new Error('Given steps must submit both duplicate-punch records');
    this.duplicatePunchWorkedShiftIds = [first.value.id, second.value.id];
  }

  async documentDuplicatePunchPairForReview(): Promise<void> {
    if (!this.wyatt || !this.context || !this.duplicatePunchWorkedShiftIds) {
      throw new Error('Given steps must establish two submitted time records and an administrator first');
    }
    this.documentedException = await this.wyatt.modules.timekeeping.documentTimeRecordException(this.context, {
      issue: 'duplicate_punch',
      workedShiftIds: this.duplicatePunchWorkedShiftIds,
      description: this.duplicatePunchDescription,
      nextAction: 'review',
    });
  }

  async areDuplicatePunchRecordsUnchanged(): Promise<boolean> {
    if (!this.database || !this.context || !this.affectedEmployeePrincipalId || !this.duplicatePunchWorkedShiftIds) {
      throw new Error('Then steps must establish two submitted time records first');
    }
    const ids = this.duplicatePunchWorkedShiftIds;
    const organizationId = this.context.organizationId;
    const employeePrincipalId = this.affectedEmployeePrincipalId;
    const rows = await withOrganization(this.database, { organizationId }, async (_transaction, client) => {
      const result = await client.query<{
        readonly id: string;
        readonly employee_principal_id: string;
        readonly started_at: string;
        readonly ended_at: string;
        readonly unpaid_break_minutes: number;
        readonly status: string;
      }>(
        `SELECT id, employee_principal_id, started_at, ended_at, unpaid_break_minutes, status
         FROM timekeeping.worked_shifts
         WHERE organization_id=$1::uuid AND id = ANY($2::uuid[])`,
        [organizationId, ids],
      );
      return result.rows;
    });
    return rows.length === 2 && ids.every((id) => {
      const row = rows.find((candidate) => candidate.id === id);
      return row?.employee_principal_id === employeePrincipalId
        && row.started_at === this.shift.startedAt
        && row.ended_at === this.shift.endedAt
        && row.unpaid_break_minutes === this.shift.unpaidBreakMinutes
        && row.status === 'submitted';
    });
  }

  get expectedDuplicatePunchRecordIds(): readonly [string, string] | undefined {
    return this.duplicatePunchWorkedShiftIds;
  }

  private contractorEngagementId?: string;
  private readonly contractorTimePrincipalId = randomUUID() as ExecutionContext['principal']['id'];
  readonly contractorTimeDates = { incorrect: '2026-01-12', missing: '2026-01-13' };
  contractorTimeCorrectionIds?: readonly [string, string];

  readonly contractorScheduleRange = { startDate: '2026-01-12', endDate: '2026-01-15' };
  readonly contractorAssignedPeriods = [
    { label: 'Inventory count', startsAtLocalTime: '08:00', endsAtLocalTime: '11:00', effectiveFrom: '2026-01-12', effectiveThrough: '2026-01-12' },
    { label: 'Reconciliation', startsAtLocalTime: '13:00', endsAtLocalTime: '15:00', effectiveFrom: '2026-01-14', effectiveThrough: '2026-01-15' },
  ];

  async publishAgreedContractorSchedule() {
    await this.setUpEmployee(['timekeeping.schedule.publish']);
    const { wyatt, context } = this;
    if (!wyatt || !context) throw new Error('Expected a schedule publisher');
    const assigned = this.contractorAssignedPeriods.map(period => ({
      ...period, employeePrincipalId: this.contractorTimePrincipalId,
    }));
    return wyatt.modules.timekeeping.publishSchedule(context, {
      shifts: [
        ...assigned,
        { ...assigned[0], label: 'Earlier assignment', effectiveFrom: '2026-01-10', effectiveThrough: '2026-01-11' },
        { ...assigned[0], label: 'Another contractor assignment', employeePrincipalId: randomUUID() as ExecutionContext['principal']['id'] },
      ],
    });
  }

  async readAgreedContractorSchedule(authorized = true) {
    if (!this.wyatt) throw new Error('Expected a published contractor schedule');
    const owner = this.contractorTimeActor();
    return this.wyatt.modules.timekeeping.getOwnSchedule({
      ...owner,
      principal: { ...owner.principal, permissions: authorized ? ['timekeeping.schedule.read.own'] : [] },
    }, this.contractorScheduleRange);
  }

  async setUpContractorTimeEngagement() {
    await this.setUpEmployee([
      'timekeeping.contractor_time.engagement.register', 'timekeeping.contractor_time.correction.review',
      'timekeeping.contractor_time.review',
    ]);
    if (!this.context || !this.wyatt) throw new Error('Expected a timekeeping organization');
    const result = await this.wyatt.modules.timekeeping.registerContractorTimeEngagement(this.context, {
      contractorPrincipalId: this.contractorTimePrincipalId,
      reviewerPrincipalId: this.context.principal.id,
      startsOn: '2026-01-10', endsOn: '2026-01-14',
    });
    if (!result.ok) throw new Error('Expected a contractor time engagement');
    this.contractorEngagementId = result.value;
  }

  async submitContractorTime(workDate: string, minutes: number, owner = true) {
    if (!this.wyatt || !this.contractorEngagementId) throw new Error('Expected a contractor time engagement');
    return this.wyatt.modules.timekeeping.submitContractorTime(this.contractorTimeActor(owner), {
      engagementId: this.contractorEngagementId, workDate, minutes,
    });
  }

  async readOwnContractorTimeRecord(workDate: string, owner = true) {
    if (!this.wyatt || !this.contractorEngagementId) throw new Error('Expected a contractor time engagement');
    return this.wyatt.modules.timekeeping.getOwnContractorTimeRecord(this.contractorTimeActor(owner), {
      engagementId: this.contractorEngagementId, workDate,
    });
  }

  async reviewContractorTime(workDate: string, outcome: 'approved' | 'correction_requested', reason: string, assigned = true) {
    if (!this.wyatt || !this.context || !this.contractorEngagementId) throw new Error('Expected a contractor time engagement');
    const reviewer = assigned ? this.context : {
      ...this.context,
      principal: { ...this.context.principal, id: this.contractorTimePrincipalId },
    };
    return this.wyatt.modules.timekeeping.reviewContractorTime(reviewer, {
      engagementId: this.contractorEngagementId, workDate, outcome, reason,
    });
  }

  async requestContractorTimeCorrection(workDate: string, minutes: number, reason: string, owner = true) {
    if (!this.wyatt || !this.contractorEngagementId) throw new Error('Expected a contractor time engagement');
    return this.wyatt.modules.timekeeping.requestContractorTimeCorrection(this.contractorTimeActor(owner), {
      engagementId: this.contractorEngagementId, workDate, minutes, reason,
    });
  }

  async decideContractorTimeCorrection(correctionId: string, outcome: 'accepted' | 'needs_more_information', reason: string, assigned = true) {
    if (!this.wyatt || !this.context) throw new Error('Expected a contractor time engagement');
    return this.wyatt.modules.timekeeping.decideContractorTimeCorrection(assigned ? this.context : {
      ...this.context,
      principal: { ...this.context.principal, id: this.contractorTimePrincipalId },
    }, { correctionId, outcome, reason });
  }

  async readContractorTimeCorrection(correctionId: string, owner = true) {
    if (!this.wyatt) throw new Error('Expected a contractor time engagement');
    return this.wyatt.modules.timekeeping.getOwnContractorTimeCorrection(this.contractorTimeActor(owner), { correctionId });
  }

  private contractorTimeActor(owner = true): ExecutionContext {
    if (!this.context) throw new Error('Expected a timekeeping organization');
    return owner ? {
      ...this.context,
      principal: { id: this.contractorTimePrincipalId, kind: 'user', permissions: [] },
    } : this.context;
  }

  async close(): Promise<void> {
    const ownerDatabase = this.ownerDatabase;
    const database = this.database;
    try {
      if (ownerDatabase && this.context && this.created) {
        await ownerDatabase.pool.query('DELETE FROM organization.workspaces WHERE organization_id=$1', [this.context.organizationId]);
      }
    } finally {
      await Promise.all([ownerDatabase?.close(), database?.close()]);
    }
  }
}
