# Onboarding edge cases: research gaps

This file separates domain guidance from candidate platform behavior. `Candidate` means a plausible process to investigate, not a universal capability. `Unknown` means the available neutral sources do not establish the workflow.

## Domain references

| Area | Supported context | Source |
|---|---|---|
| Employee induction | Induction is an organizational process; employers should plan the employee's introduction or role-related information. | [CIPD employee induction guide](https://www.cipd.org/en/knowledge/guides/employee-induction/) |
| Occupation; employment status | Occupation describes work; employment status is a separate classification question. | [ILO ISCO-08](https://isco.ilo.org/en/isco-08/); [ILO ICSE-18](https://www.ilo.org/publications/international-classification-status-employment-icse-18-manual) |
| U.S. worker classification | U.S. federal classification depends on facts about the working relationship; a contract label alone does not decide status. | [IRS worker classification](https://www.irs.gov/businesses/small-businesses-self-employed/independent-contractor-self-employed-or-employee) |

These references do not establish platform features, product availability, default workflows, or requirements for every jurisdiction.

## Candidate process areas

| Area | Candidate behavior to assess | Coverage |
|---|---|---|
| Employee induction | Share role-relevant first-day information; identify remaining assigned tasks. | Suggested; timing, channel, task requirements vary by employer. |
| Agreements | Prepare, review, sign, track required agreement signatures. | Unknown; legal form, effective date, approval, signature sequence vary. |
| Contractor engagement | Capture agreed scope or commercial terms; collect relevant evidence. | Unknown; business form, jurisdiction, engagement terms vary. |
| Administrator oversight | Review task status, follow up with workers; report only authorized information. | Suggested; permissions, status models, reporting controls vary. |
| Workflow automation | Trigger reminders from a start date or specific worker information change. | Partial candidate; support, data access, limits, failure handling require confirmation. |
| Access at engagement end | Review organization access for removal or retention when an engagement ends. | Suggested; access ownership, timing, records needs vary. |

## Unknown cases: concrete research actions

| Case to investigate | Why it matters | Next research action |
|---|---|---|
| Invitation expires, is revoked, goes to the wrong address, or needs resending | The worker may not reach onboarding; link invalidation or recovery is unknown. | For each selected platform, locate current account recovery instructions; test expired or resent invitations with authorized test accounts; record what the worker or administrator sees. |
| Duplicate worker record or email | Duplicates may split task status, evidence, communication, or access. | Create a controlled duplicate-record test; record detection, merge or correction authority, invitation behavior, audit outcome. |
| Evidence is missing, rejected, unreadable, or inconsistent | Review errors can delay a decision or create privacy risks. | For each jurisdiction or evidence type, consult the relevant authority; then test rejection notices, resubmission, reviewer ownership, retention with an authorized account. |
| Identity or work-eligibility review cannot be completed | The effect on signature, start, or work permission is not universal. | Identify the competent authority, applicable rules by jurisdiction; document decisions made by the employer, reviewer, or authority. |
| Start date changes after setup | Dates may affect communication, agreements, induction, payroll, or access. | Change a test start date at each stage; record which tasks, notices, approvals, downstream dates update or remain unchanged. |
| Employee arrangement changes | Direct employment, employer-of-record employment, or payroll arrangements may have different responsibilities, steps. | Map each intended arrangement against current employer or authority guidance; identify responsible parties; create distinct process cases where steps differ. |
| Manager, entity, role, compensation, or scope is incorrect | Incorrect setup may affect agreements, tasks, access, or payment. | Test corrections before or after signature; record who can amend each field, whether approval or new signature is needed, visible history. |
| Contractor status is uncertain or changes | A change may affect legal duties, tax handling, agreements, access, or records. | Apply current official classification guidance for the relevant jurisdiction; consult qualified counsel where needed; map the transition without treating a platform label as a legal decision. See [U.S. IRS worker classification](https://www.irs.gov/businesses/small-businesses-self-employed/independent-contractor-self-employed-or-employee) for U.S. federal guidance only. |
| A task is blocked by an unavailable service or failed message delivery | The recovery owner, retry path, worker notification are unknown. | Simulate a service outage or delivery failure; record user-visible status, retry controls, escalation contact, audit evidence, any manual alternative. |
| Administrator loses access during active onboarding | Tasks may become unowned or expose information to unauthorized users. | Remove a test administrator's access during an active process; record workflow behavior, reassignment options, alerts, audit history. |
| Automated reminder matches no workers or an unexpected population | Workers may miss messages or receive irrelevant ones. | Test zero, one, boundary-sized groups; verify selection criteria, preview recipients, execution logs, recovery before enabling automation. |
| Automated workflow runs after unrelated changes | Broad triggers may create unnecessary or repeated communications. | Change an unrelated field or a target field in separate tests; compare trigger behavior; document the narrowest available condition. |
| Workflow author cannot access sensitive data | A workflow may omit necessary conditions or expose data. | Review the role's permitted fields with an authorized administrator; test workflow configuration or execution without broader access than required. |
| Employee or contractor cannot complete a required task | Start or engagement effects; alternative procedures are unknown. | For each task, identify an owner, escalation route, accessibility option, exception approval, applicable start or work restriction from authoritative guidance. |
| Worker cannot access or correct submitted personal information | Incorrect data may persist or be exposed beyond its purpose. | Test worker access, correction, restricted visibility, deletion/retention requests against applicable privacy rules or organizational policy. |

## Additional start, evidence; handoff cases

| Case to investigate | Why it matters | Next research action |
|---|---|---|
| Start date changes before or after agreement signature | A date change can affect signature validity, required checks, orientation, payroll, access, delivery schedules. | Test a date change at each handoff; identify who approves it, whether terms need amendment or re-signature, which parties receive notice. Do not assume every dependent date updates automatically. |
| Worker begins before a jurisdictional authorization check is complete | Permitted start timing differs by country or process. | For each work location, consult the responsible authority. For U.S. Form I-9, check current USCIS timing; for UK right-to-work checks, use current Home Office guidance. Do not generalize either rule. [USCIS Form I-9 instructions](https://www.uscis.gov/sites/default/files/document/forms/i-9instr.pdf); [UK Home Office employer's guide](https://www.gov.uk/government/publications/right-to-work-checks-employers-guide) |
| Reviewer asks for a specific identity or work-authorization document | A request may be unlawful or discriminatory; identity evidence is not interchangeable across jurisdictions. | Confirm the allowed procedure with the competent authority or qualified counsel. For U.S. Form I-9, verify the employee's choice among acceptable documents; verify the prohibition on document-specific demands. [USCIS Form I-9 instructions](https://www.uscis.gov/sites/default/files/document/forms/i-9instr.pdf) |
| Personal data is collected without a stated purpose or beyond the stated purpose | Unnecessary collection or indefinite retention can create privacy risk. | Map each field, document to purpose, access, notice, retention, disposal. Check applicable privacy law; UK ICO guidance supports data minimisation, justified retention but sets no universal period. [ICO employment records guidance](https://ico.org.uk/for-organisations/uk-gdpr-guidance-and-resources/employment/employment-practices-and-data-protection-keeping-employment-records/collecting-and-keeping-employment-records/) |
| Required safety training is missing before a hazardous assignment | A generic orientation completion flag may not show that hazard-specific training occurred before exposure. | Identify applicable local safety rules or task hazards. For U.S. workplaces, consult OSHA training guidance or relevant standards; document language, timing, any competency evidence required by the rule. [OSHA safety training resources](https://www.osha.gov/safety-management/education-training) |
| Equipment or access is unavailable on the expected start date | Worker readiness may depend on physical delivery, account approvals, or local arrangements not part of onboarding software. | Identify a human owner, secure alternate arrangement, access approval, asset custody, worker notice. Test failed delivery or provisioning without assuming the worker may or may not start. |
| Orientation is inaccessible or does not match the worker's role or work location | Generic materials can omit local, role-specific, or accessible instructions. | Ask the worker or relevant manager to identify missing content, format, language, contact route. Determine required accommodations; safety content from applicable rules. Do not assume every employer uses the same format. [CIPD employee induction](https://www.cipd.org/en/knowledge/guides/employee-induction/) |
| An onboarding task is complete but the reviewer cannot confirm it | Completion, acceptance are distinct, especially for agreements, evidence, or training. | Test worker confirmation, reviewer decision, correction request, final status separately. Establish the evidence, permission model without exposing underlying sensitive documents unnecessarily. |

## Research method

- Use current labor, tax, immigration, privacy, or benefits authorities for jurisdiction-specific legal questions.
- Use standards or domain guidance to frame process categories, not as proof of a platform workflow.
- For each platform-dependent candidate, record the exact plan, jurisdiction, user role, configuration, observed outcome, evidence date.
- Use authenticated role-based walkthroughs for behavior that public documentation does not establish.
- Keep unresolved behavior as a question until verified; do not infer a legal duty or universal workflow.

## Onboarding decision dispositions (2026-11-06)

The recommendations and concrete decision owners needed for each unaccepted onboarding scenario are centralized in [blocked-item-options.md](../blocked-item-options.md#onboarding-scenarios-options-and-decisions-reviewed-2026-11-06). Keep all the feature scenarios as candidates unless tagged accepted; `@out-of-scope` contractor details remains retained and visible. Notebooks and vendor sources are research, not legal authority or proof of Wyatt feature entitlement.

Critical jurisdiction boundaries: U.S. Form I-9 is a covered-employment process with defined employee/employer sections, timing, and document-choice safeguards; it is not a general identity checklist. UK right-to-work checks are prescribed for covered UK employment and should not be generalized. OSHA HazCom training only supports training in the specified hazardous-chemical circumstances, not all orientation. UK ICO material is conditional and does not yield a global correction SLA or retention duration. Current feature comments state these qualifications; no material overstatement found.

Vendor evidence quality: NotebookLM's official Deel guide source `5d65f8a3-dde4-4ec1-843a-f30217bb6eda` covers Deel EOR employee onboarding and its own listed task/start process only. The Rippling comparison source `8b910fa8-9d65-47a6-9fcd-a9e360b2b26a` is marketing/comparison, not detailed workflow proof. No feature entitlement or Wyatt requirement inferred; see the legal notes for query limitations and source URLs. No official source addition was needed.

Any future execution must use local Wyatt code/storage and deterministic local-only adapters. No live auth/OAuth provider, government, payroll, email vendor, or other third-party service calls are in E2E scope.

See [the general classification map](../hr-erp/classification-map.md) plus [tag system](../hr-erp/tags.md).