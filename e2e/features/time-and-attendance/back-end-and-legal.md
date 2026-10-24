# Timekeeping process, legal notes

See the [capability map](../hr-erp/classification-map.md), [tag system](../hr-erp/tags.md), [source register](../hr-erp/source-register.md). Scenarios in this folder describe generic process candidates, not guaranteed product behavior.

## Separate process paths, handoffs

1. **Scheduling:** an authorized planner prepares shifts with effective dates. A schedule may guide staffing, but it is not proof of hours actually worked. Conflicts with leave, overlapping shifts, coverage, plus assignment priority need organization-specific rules.
2. **Time capture, attendance:** a worker or authorized source records actual work. An employee or contractor may review or correct a record according to their relationship, agreement, plus policy. Missing, duplicate, late, inconsistent records need visible exception handling.
3. **Leave, holidays:** a worker requests time away; an authorized decision-maker reviews the request against applicable policy, law. Leave approval, public-holiday calendars are separate from scheduled shifts, time worked. Entitlement, notice, carryover, evidence rules depend on jurisdiction, worker coverage.
4. **Approval:** an authorized approver reviews records or requests. The organization must define denial reasons, correction routes, delegation, the process when the approver is unavailable. No universal escalation path is established here.
5. **Payroll handoff:** approved time may become a pay input after reconciliation. Record the period, source, approval status, adjustments, transfer outcome where the process supports them. Whether transfer is automatic, its cutoff, correction window, payroll inclusion are unknown without organization evidence.

Attendance records, schedules, leave decisions, payroll inputs serve different purposes. Do not treat a scheduled shift as proof of hours worked, an approved leave request as a time record, or an approved time entry as proof it reached payroll.

## Records, access, privacy, retention

Limit access to workers' own records, plus roles that need them for scheduling, approval, people administration, payroll. The actual permission model is product-specific, organization-specific; it requires verification. Record the reason, authority for corrections where applicable policy requires it; the cited laws establish record duties, not a universal software audit-log design.

Collect only the time, schedule, leave, supporting details needed for the defined purpose. Health-related leave details can be sensitive personal information; applicable privacy law, access restrictions, retention schedules, disclosure duties must be researched for each jurisdiction. No single global retention period is asserted.

For the **United States, federal FLSA scope**, covered employers must keep accurate records for covered non-exempt employees. Payroll records generally must be retained for three years; records used to compute wages, including time cards, work schedules, generally for two years. Keep records available for inspection as required. These periods do not settle other federal, state, local, contractual, industry requirements. [U.S. DOL Fact Sheet 21: Recordkeeping Requirements](https://www.dol.gov/agencies/whd/fact-sheets/21-flsa-recordkeeping) (`@jurisdiction_us`, `@evidence_government_guidance`).

## Sourced jurisdiction-specific rules

### United States: federal FLSA

For covered non-exempt employees, the FLSA generally requires overtime of at least 1.5 times the regular rate for hours worked over 40 in a fixed, recurring 168-hour workweek. The workweek may begin on any day, at any hour; hours may not be averaged across workweeks. Federal law does not require overtime solely because work occurs on a weekend, holiday, or rest day, nor does it generally require a holiday premium. State or local laws, agreements, policies may add requirements. [U.S. DOL Fact Sheet 23: Overtime Pay Requirements](https://www.dol.gov/agencies/whd/fact-sheets/23-flsa-overtime-pay) (`@jurisdiction_us`, `@evidence_government_guidance`).

FLSA recordkeeping guidance does not prescribe a particular timekeeping method, product workflow, universal time zone. These notes address only the cited federal scope. A worker label does not establish legal status; assess the applicable tests, facts. [U.S. DOL Fact Sheet 21](https://www.dol.gov/agencies/whd/fact-sheets/21-flsa-recordkeeping); [U.S. DOL Fact Sheet 13: Employment Relationship](https://www.dol.gov/agencies/whd/fact-sheets/13-flsa-employment-relationship).

### Great Britain: working-time overview

The UK government states that the usual maximum working week is 48 hours averaged over 17 weeks, with opt-out, role-specific exceptions; workers under 18 have separate daily, weekly limits. The page says employers must keep some working-hours records, but points to Acas for record detail. Do not apply this rule outside its stated jurisdiction or assume every worker, role has identical coverage. [GOV.UK: Maximum weekly working hours](https://www.gov.uk/maximum-weekly-working-hours) (`@jurisdiction_gb`, `@evidence_government_guidance`).

The legal sources do not establish an exact product workflow for schedules, exceptions, approvals, records, payroll handoff. Leave entitlement, holiday-pay rules need separate current jurisdiction-specific research before asserting them here.

## Research actions, open questions

- Establish worker status, work location, legal entity, applicable workweek, agreement, local policy before testing or applying a rule.
- Verify whether conflicting shifts or leave requests are detected, which assignment wins, who may resolve a conflict.
- Confirm handling for missing, duplicate, late, malformed, corrected, schedule-mismatched records; identify visible status, authorized editor, reason history, recovery route.
- Confirm leave, public-holiday calendars, request rules, denial information, appeal route, privacy controls for sensitive supporting details.
- Confirm approver delegation, unavailability escalation, deadlines, whether approval is required before payroll preparation.
- Verify payroll transfer existence, cutoff plus timezone, late amendments, rejected transfers, reconciliation ownership, whether a correction changes a closed pay period.
- Test daylight-saving transitions, overnight shifts, time-zone views only in an authorized non-production organization. Compare worker, approver, report, payroll views.
- Ask the applicable labor authority or qualified local counsel to confirm current legal scope. This document is not legal advice.
