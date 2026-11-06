# Attendance edge cases, research gaps

`Suggested` means a generic workflow candidate, not verified product behavior. `Partial` means a cited source supports only part of the claim. `Unknown` means neutral sources do not establish the behavior. See [processing plus legal notes](./back-end-and-legal.md), the [capability map](../hr-erp/classification-map.md), [tags](../hr-erp/tags.md), plus [source register](../hr-erp/source-register.md).

## Sourced legal boundaries

| Case | Status / evidence |
|---|---|
| Accurate time, wage records | `Partial` (`@jurisdiction_us @evidence_government_guidance @coverage_partial`): covered U.S. FLSA employers generally retain payroll records for three years; supporting wage-computation records, including time cards, work schedules, for two years. The rules do not prescribe a software workflow. [U.S. DOL Fact Sheet 21](https://www.dol.gov/agencies/whd/fact-sheets/21-flsa-recordkeeping) |
| Workweek overtime calculation | `Partial` (`@jurisdiction_us @evidence_government_guidance @coverage_partial`): for covered non-exempt workers, FLSA overtime generally applies above 40 hours in a fixed, recurring 168-hour workweek; hours cannot be averaged across weeks. [U.S. DOL Fact Sheet 23](https://www.dol.gov/agencies/whd/fact-sheets/23-flsa-overtime-pay) |
| Weekend, holiday work | `Partial` (`@jurisdiction_us @evidence_government_guidance @coverage_partial`): federal FLSA does not require overtime solely for weekend, holiday, or rest-day work, nor generally require a holiday premium. Other law, agreements, policy may add requirements. [U.S. DOL Fact Sheet 23](https://www.dol.gov/agencies/whd/fact-sheets/23-flsa-overtime-pay) |
| Weekly working-time limit | `Partial` (`@jurisdiction_gb @evidence_government_guidance @coverage_partial`): Great Britain guidance states a usual 48-hour weekly average over 17 weeks, with exceptions plus opt-out; separate limits apply to workers under 18. Applicability must be checked. [GOV.UK: Maximum weekly working hours](https://www.gov.uk/maximum-weekly-working-hours) |
| Leave entitlement, holidays | `Unknown`: the sources cited here do not establish a universal entitlement, approval rule, notice period, carryover, holiday-pay calculation. Research the actual jurisdiction, worker coverage, contract, policy before making a legal claim. |

## Unknown behavior, concrete research actions

| Case | Status, reason it remains open | Concrete research action |
|---|---|---|
| Conflicting schedules | `Unknown`: no source establishes overlap detection, priority between schedule, leave, or who resolves conflicts. | In an authorized test organization, create overlapping shifts, plus a shift during approved leave. Capture warnings, permitted resolution, affected-worker notices, final schedule. |
| Missing record or clock-out | `Partial`: an authorized administrator can manually record a missing-clock-out note against a published shift, including an explanation and chosen correction/review next action. This does not define detection, reminders, worker visibility, decision status, correction rights/deadlines, payroll effects, or cases without a published shift. | Define those remaining policies separately; test who sees the exception, who can execute the selected action, and its status/history. Keep missing time-record, duplicate, and late-entry cases separate. |
| Duplicate time record | `Partial`: an administrator can manually document a duplicate-punch issue by identifying two submitted records for the same worker, preserving the explanation and selected review next action. This does not detect duplicates, reject either entry, mutate either record, or affect payroll. | Keep automatic detection, rejection, and payroll behavior out of this note flow; require a separate accepted policy before adding them. |
| Late time submission or correction | `Unknown`: cutoff, late-entry access, approval path, closed-period treatment are organization-specific questions. | Submit entries before, plus after, the configured cutoff; then amend an approved record. Capture visible status, approver route, pay-period treatment, reconciliation outcome. |
| Shift differs from schedule | `Unknown`: scheduled time need not equal actual work; detection, treatment are not established. | Compare a record with an early start, late finish, or unscheduled shift against its schedule. Confirm whether actual time remains visible, including how the discrepancy is reviewed. |
| Approval denial | `Unknown`: legal record accuracy does not establish denial reason requirements, worker appeal rights, correction routing. | Decline a test entry, plus a leave request. Record the worker-visible reason, next action, resubmission route, whether disputed hours remain documented. |
| Approver unavailable | `Unknown`: no universal substitute approver or escalation deadline is sourced. | Make the assigned approver unavailable in a test workflow. Confirm who can reassign, who authorizes reassignment, pending visibility, payroll impact. |
| Leave, holiday conflict | `Unknown`: entitlement, calendar authority, request priority, holiday pay depend on jurisdiction, policy. | Select the relevant jurisdiction, plus policy first. Test a leave request overlapping a scheduled public holiday; confirm decision, balance, pay treatment with authoritative sources. |
| Payroll handoff | `Unknown`: neutral sources do not establish automatic transfer, timing, cutoff, inclusion, error recovery. | Compare approved records with a non-production payroll preview. Confirm transfer ownership, rejection handling, late changes, reconciliation sign-off, closed-period correction route. |
| Time zone, daylight saving | `Unknown`: cited legal guidance does not define timestamp conversion, skipped or repeated local times, displayed elapsed hours. | Test overnight shifts across spring-forward, plus fall-back dates. Compare worker, approver, report, workweek totals, payroll views. |
| Import, malformed record | `Unknown`: no cited source establishes supported formats, offset handling, invalid-row behavior, import audit history. | Import explicit offsets, local timestamps, malformed rows, plus duplicates in a non-production organization. Record accepted rows, errors, correction access, history. |
| Privacy, retention | `Unknown` beyond the stated legal scope: privacy basis, access, disclosure, retention vary by jurisdiction, data type. | Map each record type alongside its purpose to applicable privacy rules, labor rules. Confirm access, deletion or retention schedule, handling of health-related leave details with qualified privacy/legal review. |

## Research limits

- Separate scheduled shifts, actual attendance, approved leave, payroll inputs; one is not proof of another.
- Keep employee, contractor rules distinct. A label alone does not determine legal status.
- U.S. federal FLSA, Great Britain working-time guidance are limited to their stated scope; do not generalize them globally.
- Preserve test evidence: jurisdiction, worker category, policy, role, configuration, sample record, visible outcome, source date.
