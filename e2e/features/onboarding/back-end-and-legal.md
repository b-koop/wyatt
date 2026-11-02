# Onboarding processing: legal boundaries

This document separates jurisdiction-specific duties from candidate workflows. It does not give legal advice or claim that any platform provides these capabilities. See the [capability map](../hr-erp/classification-map.md), [tag system](../hr-erp/tags.md), plus the [source register](../hr-erp/source-register.md).

## Candidate processing handoffs

A generic onboarding path may pass work among the hiring decision-maker, people operations, the worker, a qualified reviewer, payroll, identity staff, access staff, equipment custodians, plus orientation owners. The organization must define each handoff owner. A workflow proposal is not evidence of a software feature or a universal business rule.

| Handoff | Records or checks to consider | Unknowns to resolve |
|---|---|---|
| Approved engagement to onboarding setup | Worker category, legal entity, work location, role, manager, agreed scope, effective start date, approved terms | Who may approve or correct each field; whether a distinct arrangement changes the process |
| Setup to worker | Required information, agreement versions, stated purposes, privacy notice, task owner, due dates | Which data is necessary; which tasks are conditional; accessible or alternate completion routes |
| Worker to reviewer | Agreement status; any required identity, tax, or work-authorization evidence | Competent reviewer, accepted evidence, review deadline, correction path, whether work may start |
| Review to payroll or engagement administration | Verified, authorized details; effective dates; unresolved exceptions | Applicable tax year, payment cutoff, classification decision-maker, transfer controls |
| Setup to identity or access teams | Approved access role, equipment request, delivery or collection arrangement, responsible custodian | Least-privilege approvals, delivery failure, asset custody record, whether access depends on a legal or safety prerequisite |
| Orientation to manager or safety owner | Role, work location, required orientation, completion evidence | Which training is required before exposure to a hazard; language or accessibility needs |
| Start-date change to affected owners | Approval, old/new effective dates, affected tasks, notices | Whether agreement amendment or re-signature is needed; which dependent processes require recalculation |
| Completion to records governance | Status, decision evidence, restricted records, retention category, exceptions | Applicable retention schedule, access rights, correction requests, secure disposal |

These are proposed coordination points, not legally mandated records in every organization. Minimize sensitive evidence; restrict it to authorized reviewers. A status or decision record may be sufficient where the underlying evidence need not be retained; determine the rule by jurisdiction or record type.

## Established requirements with limited scope

### United States: Form I-9

For covered U.S. employment, the employee generally completes Section 1 no later than the first day of employment. The employer generally completes Section 2 within three business days after the first day. If employment lasts fewer than three business days, Section 2 is due on the first day. The employee chooses from acceptable documents; an employer must not demand particular documents based on citizenship, immigration status, or national origin. Apply current instructions, exceptions, or applicable rules to the facts. [USCIS Form I-9 instructions](https://www.uscis.gov/sites/default/files/document/forms/i-9instr.pdf)

The U.S. rule does not establish identity or work-authorization evidence requirements in other countries. Keep the employment authorization review distinct from generic identity-data collection. Do not imply that every onboarding task must finish before a start date.

### United States: contractor onboarding stub

The generic U.S. onboarding stub remains in scope. Detailed contractor field requirements, product decisions about classification, conditional Form W-9 collection, and state-specific new-hire reporting are `@out-of-scope` for now. IRS federal tax classification depends on the full working relationship, including behavioral control, financial control, and the relationship of the parties; a contract label or onboarding choice does not decide it. Form W-9 supplies a U.S. payee's TIN to a payer that needs it for information reporting, so it belongs in the applicable payer/tax workflow rather than as an unconditional contractor signup field. State new-hire reporting requirements, including whether contractor reporting applies, vary by state. Revisit these items when launch states, payment services, reporting responsibilities, and record-retention rules are defined. [IRS worker classification](https://www.irs.gov/businesses/small-businesses-self-employed/employee-common-law-employee), [IRS Form W-9](https://www.irs.gov/forms-pubs/about-form-w-9), [HHS state new-hire reporting reference](https://ocsp.acf.hhs.gov/irg/irgpdf.pdf?addrClassType=EMP&addrType=NHR&geoType=OGP&groupCode=EMP)

### United Kingdom: right-to-work checks

The UK Home Office employer guidance describes prescribed right-to-work checks that employers must complete before employment starts to establish a statutory excuse against a civil penalty. The method or evidence depends on the person's circumstances. Follow current guidance; avoid treating this as a global rule. [Home Office employer's guide to right-to-work checks](https://www.gov.uk/government/publications/right-to-work-checks-employers-guide)

### United Kingdom: employment-record privacy

The Information Commissioner's Office advises organizations to collect employment records that are adequate, relevant, limited to what is necessary; then set justified retention periods. UK data-protection guidance does not supply one retention period for all onboarding records. Identify purpose, access, sharing, retention, disposal by record category. See [ICO guidance on employment record collection, retention](https://ico.org.uk/for-organisations/uk-gdpr-guidance-and-resources/employment/employment-practices-and-data-protection-keeping-employment-records/collecting-and-keeping-employment-records/)

### United States: workplace safety

OSHA's Hazard Communication Standard requires training at initial assignment to an area where hazardous chemicals are present, as well as when a new chemical hazard is introduced. Other hazards may have different requirements. The standard does not make generic orientation a legal prerequisite for every job. [29 C.F.R. § 1910.1200(h)](https://www.osha.gov/laws-regs/regulations/standardnumber/1910/1910.1200)

## Legal duties versus workflow proposals

- **Legal duties** above name the jurisdiction or source. Check current law, exceptions, worker category, location, effective dates before applying them.
- **Workflow proposals** in the role features describe possible user-visible behavior. Their tags mark evidence status; citations support the domain or legal context, not product behavior.
- Do not use a contractor label, occupation, or software field as a legal classification decision. In the United States, federal tax classification uses the facts of the relationship; other legal tests may differ. [IRS worker classification](https://www.irs.gov/businesses/small-businesses-self-employed/independent-contractor-self-employed-or-employee); [ILO ICSE-18](https://www.ilo.org/publications/international-classification-status-employment-icse-18-manual)
- Electronic signature law is transaction- or jurisdiction-dependent. U.S. federal law addresses legal effect in covered transactions; it does not decide every required term or signature sequence. [15 U.S.C. § 7001](https://uscode.house.gov/us/usc/119-118/t15/s7001/)
- Induction is a recognized people-practice activity, but task tracking, reminders, access provisioning, equipment delivery, or start-date automation remain candidate workflows. [CIPD employee induction](https://www.cipd.org/en/knowledge/guides/employee-induction/)

## Research gaps

1. For each work country, identify the competent authority, review method, deadline, allowed evidence, follow-up rules, record retention for work authorization.
2. Map engagement models or legal entities to the responsible party for agreements, worker classification, payroll, evidence review.
3. Determine which agreements require signatures, countersignature, amendments, particular delivery, based on jurisdiction; terms.
4. Define minimum necessary data, privacy notices, permitted roles, worker access, correction routes, retention periods, secure deletion by record type.
5. Identify role-specific safety training timing from applicable authorities; do not treat generic orientation as a substitute.
6. Test start-date changes before or after agreement signature, evidence review, access requests, equipment shipment, task completion. Record which steps need approval, notice, correction.
7. Establish recovery ownership for inaccessible invitations, rejected evidence, failed messages, unavailable reviewers, duplicate records, delayed equipment.
8. Verify that a task exception does not imply a universal right to start, universal work restriction, or legal determination. Record the qualified decision-maker plus the source for each case.

Related scenarios: [employee](./employee.feature), [contractor](./contractor.feature), [admin](./admin.feature), plus [edge cases](./edge-case.md).
