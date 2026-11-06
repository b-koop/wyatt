# FLSA recordkeeping research for Wyatt

**Status:** Research input; not a legal opinion or an accepted product decision.
**Reviewed:** 2026-11-04

## Scope and source hierarchy

This note evaluates U.S. Fair Labor Standards Act (FLSA) recordkeeping requirements relevant to Wyatt timekeeping and payroll records, and summarizes publicly documented Rippling and Deel capabilities. The eCFR regulations are the primary legal sources below. Department of Labor (DOL) fact sheets are explanatory summaries; the DOL states they are general information and do not have the force and effect of law. Confirm coverage, exemptions, and overlapping state/local requirements with employment counsel.

## Legal findings

### Coverage and record types

Part 516 recordkeeping requirements apply to employers subject to the FLSA provisions. FLSA coverage can arise through enterprise or individual coverage; coverage is fact-specific. Do not present FLSA recordkeeping as an identical requirement for every worker or every employer.

For records required by 29 CFR § 516.2, payroll records include employee full name, address and ZIP code, birth date when under 19, sex and occupation, workweek start, pay basis and applicable regular rate, included/excluded remuneration details, daily and weekly hours, straight-time earnings, overtime premium, additions and deductions, total wages per pay period, and payment date and covered pay period. Individual records must show dates, amounts, and nature of wage additions and deductions. The regulation allows a shared notation of the workweek start when it is common to the workforce or establishment.

Employees qualifying for specified Part 541 exemptions are not thereby free of recordkeeping. Section 516.3 requires a modified set of records for those employees, including enough compensation detail to calculate total remuneration each pay period; it excludes specified § 516.2 fields. A product must not assume all employee types use one identical time-record template.

Sources:
- [29 CFR § 516.2 — Records to be kept](https://www.ecfr.gov/current/title-29/subtitle-B/chapter-V/subchapter-A/part-516/subpart-A/section-516.2)
- [29 CFR § 516.3 — Records for employees subject to Part 541 exemptions](https://www.ecfr.gov/current/title-29/subtitle-B/chapter-V/subchapter-A/part-516/subpart-A/section-516.3)
- [DOL Fact Sheet #14 — Coverage](https://www.dol.gov/agencies/whd/fact-sheets/14-flsa-coverage)

### Retention minimums

The regulations distinguish record categories and their retention clocks:

- **Three years:** payroll records containing required employee data, measured from the last date of entry; specified agreements, plans, contracts, certificates/notices, and sales/purchase-volume records have their own clocks described in § 516.5.
- **Two years:** basic time and earnings records (including time cards/sheets and piecework records), wage-rate tables, and records underlying wage additions or deductions; applicable clocks are specified in § 516.6.

These are minimum periods for the categories in the regulation, not a universal two- or three-year policy for every document. Other laws, claims, or holds may require longer retention; this research does not determine those periods.

Sources:
- [29 CFR § 516.5 — Records to be preserved for three years](https://www.ecfr.gov/current/title-29/subtitle-B/chapter-V/subchapter-A/part-516/subpart-A/section-516.5)
- [29 CFR § 516.6 — Records to be preserved for two years](https://www.ecfr.gov/current/title-29/subtitle-B/chapter-V/subchapter-A/part-516/subpart-A/section-516.6)
- [DOL Fact Sheet #21 — Recordkeeping](https://www.dol.gov/agencies/whd/fact-sheets/21-flsa-recordkeeping)

### Storage, access, and production

The regulations do not prescribe one form or order. Records must be safe and accessible at the place(s) of employment or at an established central recordkeeping office where records are customarily maintained. When records are kept at a central office away from the workplace, they must be made available within **72 hours after notice** from the Administrator or an authorized representative. Officials may inspect and transcribe records. Employers must provide requested extensions, recomputations, transcriptions, or reports in the circumstances described by § 516.8.

Electronic storage is not categorically excluded. Section 516.1 permits microfilm or other basic source documents of automatic word/data-processing memory if adequate viewing equipment is available, reproductions are clear and identifiable by date or pay period, and requested extensions or transcriptions can be provided. DOL permits any timekeeping method if records are complete and accurate. For a fixed schedule, the employer may retain the schedule and indicate when followed; when it is not followed, the actual hours worked must be recorded.

Sources:
- [29 CFR § 516.1 — Form and order of records](https://www.ecfr.gov/current/title-29/subtitle-B/chapter-V/subchapter-A/part-516/subpart-A/section-516.1)
- [29 CFR § 516.7 — Place for keeping records and availability](https://www.ecfr.gov/current/title-29/subtitle-B/chapter-V/subchapter-A/part-516/subpart-A/section-516.7)
- [29 CFR § 516.8 — Records to be made available](https://www.ecfr.gov/current/title-29/subtitle-B/chapter-V/subchapter-A/part-516/subpart-A/section-516.8)
- [29 CFR § 516.2(c) — Fixed schedules](https://www.ecfr.gov/current/title-29/subtitle-B/chapter-V/subchapter-A/part-516/subpart-A/section-516.2)
- [DOL Fact Sheet #21](https://www.dol.gov/agencies/whd/fact-sheets/21-flsa-recordkeeping)

### Accuracy and corrections

The sources require accurate, complete records, but the cited provisions do not prescribe a particular correction workflow, immutable audit-log format, or record-versioning design. Wyatt's append-only correction model in [ADR 0009](../adr/0009-bitemporal-records.md) is an architectural choice that can support traceability; do not describe that design as an express FLSA mandate.

## Competitor research

These findings describe what the cited public materials document, not the full capability of either product. Missing public documentation is not proof that a capability is absent. Neither vendor source establishes that using its product alone guarantees FLSA compliance.

### Rippling

- Its [HR document-management page](https://www.rippling.com/hr-document-management) describes creating/uploading employee documents and storing signed employee paperwork; it says signed documents remain available after employment ends. This statement is about signed employee documents and should not be generalized to all time, payroll, or audit data.
- Its [Time API guide](https://developer.rippling.com/documentation/rest-api/guides/time-getting-started.md) documents retrieval of time entries, time cards, and shift inputs, subject to API scopes and permissions. The [time-entry guide](https://developer.rippling.com/documentation/rest-api/guides/create-time-entry.md) includes time details and created/updated timestamps and documents update/delete operations. Timestamps do not establish a full immutable history.
- Its [payroll-records article](https://www.rippling.com/blog/payroll-records) summarizes three-/two-year FLSA periods and notes state requirements may be longer. It is vendor guidance, not law or a product retention commitment.
- The reviewed sources do not establish product-wide retention/deletion periods for time entries, payroll records, or audit logs; a dedicated inspection package; or an immutable change history.

### Deel

- [Timesheet review and approval documentation](https://help.letsdeel.com/hc/en-gb/articles/20890527496593-How-To-Review-And-Approve-Submitted-Timesheet-Hours) describes submitting, reviewing, approving/rejecting, and viewing timesheet history/status. It says approved shifts may be deleted before cutoff and corrections after payroll processing require an adjustment request.
- Deel's [reports catalog](https://help.letsdeel.com/hc/en-gb/articles/22916949854737-What-Kinds-Of-Reports-Can-Be-Generated-On-Deel) lists a Time Tracking Summary and describes report customization/export subject to report and organization settings. It also lists People History for worker-data changes; the public description does not establish time-entry or payroll edit history.
- [Document-management guidance](https://help.letsdeel.com/hc/en-gb/articles/15011445081745-Uploading-and-Managing-Documents-Into-the-Deel-Platform) documents shared/compliance documents, permissions, downloads, and some user deletion actions. It does not establish that this document area is the system of record for timesheets/payroll records.
- The reviewed sources do not specify statutory retention periods, post-termination retention for timesheets/payroll, deletion recovery/history, or an FLSA inspection workflow/guarantee.

## Wyatt implications and open product decisions

The repository's current `e2e/features/time-and-attendance/employee.feature` describes employee shift entry and correction but does not specify employer record retention, the full applicable record set, production for inspection, or which role can retrieve records. Existing scenarios are generic process candidates, not proof of implemented behavior.

Evidence-backed requirements and product decisions:

1. Keep the record fields applicable to the worker's coverage and pay classification, including daily and weekly hours and required payroll details; represent the applicable category rather than assuming every worker has the same fields.
2. Wyatt stores document contents in private encrypted object storage, with organization-scoped metadata in Wyatt.
3. Each document has both an individual owner and an owning organization. An explicitly associated active party may retrieve it. Within an organization, authorized groups or access tags determine which additional members—including Legal staff—may retrieve which documents. Legal department membership alone does not bypass the organization's configured access rules. No access crosses organization boundaries.
4. The individual owner, owning organization through its authorized representatives, or an authorized Legal group may soft-delete a document. Soft-deleted documents are hidden from normal retrieval; authorized Legal staff may restore them during the 365-day recovery period.
5. After the 365-day recovery period, a document may be permanently purged only when no applicable legal retention requirement or hold prevents deletion. Support retention by record category and the applicable regulatory clock start, with longer retention where required.
6. Make records safe, identifiable by date/pay period, retrievable, viewable, and producible as clear copies/calculations. Track inspection requests and fulfillment with an export package; central-office records must be made available within the regulation's 72-hour window after notice.
7. Preserve actual worked hours when a fixed schedule is not followed. Retain correction history as a Wyatt product decision supporting reliable records, not as a specifically mandated FLSA correction format.

### Behavior scenarios for document access, deletion, and inspection

These scenarios record the confirmed product decisions; they do not imply that document management is implemented.

```gherkin
Feature: Store and retrieve organization documents

  Rule: Users retrieve documents only when authorized within their organization

    Scenario: Individual owner and organization owner retrieve their document
      Given a document has an individual owner and an owning organization
      And the individual owner or an authorized representative of the owning organization requests it
      When the user retrieves the document
      Then the document is available to that user

    Scenario: Explicitly associated active party retrieves a document
      Given a document belongs to an organization
      And the user is explicitly associated with the document as an active party
      When the user retrieves the document
      Then the document is available to that user

    Scenario: Organization access setup grants a group access to tagged documents
      Given an organization has configured a group to access documents with a particular access tag
      And the user belongs to that group
      And the document has that access tag
      When the user retrieves the document
      Then the document is available to that user

    Scenario: User without a matching party or group association is denied
      Given a document belongs to the user's organization
      And the user is neither associated with the document nor in a group authorized for it
      When the user attempts to retrieve the document
      Then the document is not disclosed to that user

    Scenario: Legal staff access documents through their configured organization group
      Given a document belongs to the user's organization
      And the user's Legal group is configured to access that document
      When the user retrieves the document
      Then the document is available to that user

    Scenario: Organization access rules do not grant access across organizations
      Given a document belongs to a different organization
      And the user belongs to a group with access to documents in their own organization
      When the user attempts to retrieve the document
      Then the document is not disclosed to that user

  Rule: Document deletion preserves the recovery period and applicable legal retention

    Scenario: Document owner soft-deletes a document
      Given the user owns a document
      When the user soft-deletes the document
      Then the document is hidden from normal retrieval
      And Legal can restore it during the 365-day recovery period

    Scenario: Legal retention extends beyond the 365-day recovery period
      Given a soft-deleted document is subject to a longer legal retention period or hold
      And 365 days have passed since it was soft-deleted
      When the document becomes eligible for permanent deletion
      Then it remains preserved while the legal retention period has not elapsed or a hold remains

  Rule: Inspection requests are tracked through production of requested records

    Scenario: Employer tracks fulfillment of an inspection request
      Given an authorized employer representative has received a records inspection request
      When the representative fulfills the request
      Then the request has a recorded fulfillment status
      And the requested records are available in an export package

    Scenario: Centrally held records are produced within the required window
      Given records are held at a central office away from the place of employment
      And an authorized representative has given notice requesting those records
      When the employer makes the records available
      Then the records are available within 72 hours after notice
```

Remaining product details:

- Define which organization role may act for the organization owner, and which users may change the document's owner, active-party associations, or access tags.
- Choose the organization-level access mechanism: groups with document tags, groups mapped to tags, or another explicit policy. Define who administers group membership and access rules, and how owner/party access combines with group access.
- Define who may submit/fulfill an inspection request, the request states and escalation path, and how the export package identifies the requested scope.
- Define what users see when legal preservation prevents permanent deletion after the 365-day recovery period.
- Which worker categories/jurisdictions will Wyatt support first, and how will coverage/classification determine the required fields and schedule?
- What record of timekeeping corrections should Wyatt expose to workers and employers? The legal sources reviewed do not mandate a particular correction-log design.

## Current Wyatt architecture fit

ADR 0009 already requires append-only correction evidence and states that applicable retention requirements and legal holds govern purging. The architecture document says retention policies belong to the owning module/worker and that no expiry is inferred. This is consistent with not hard-coding an unexplained global two- or three-year purge. This research does not amend those architecture decisions or establish that the current product implements payroll recordkeeping.
