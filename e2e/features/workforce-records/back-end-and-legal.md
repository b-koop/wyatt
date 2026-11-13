# Workforce records: processing plus legal boundaries

This section describes generic handoffs plus legal boundaries. It does not claim that any product supports these workflows. See the [capability map](../hr-erp/classification-map.md), [tag rules](../hr-erp/tags.md), plus [source register](../hr-erp/source-register.md).

**Decision status and current research:** the five formerly blocked workforce scenarios now use selected working defaults, with historical acceptance of other scenarios unchanged. These are product workflow choices, not universal law; statutory scope, response timing, retention, and field-level authority remain jurisdiction-specific configuration. See [workforce options, selected defaults, and evidence](../blocked-item-options.md#workforce-records-profile-and-data-governance-decisions). Reviewed 2026-11-06.

## Current legal applicability and evidence limits (reviewed 2026-11-06)

- **EU GDPR:** Regulation (EU) 2016/679 has applied since 25 May 2018. It applies only where the material and territorial scope in Articles 2–3 is met. Articles 5(1)(d), 5(1)(e), 12–16, 17 and 32 respectively address accuracy, storage limitation, rights-process communication, access/rectification, qualified erasure and appropriate security. These provisions do not set a universal workforce-file retention period, matching/merge rule, profile schema, approval workflow, or role matrix. Official text: [Regulation (EU) 2016/679](https://eur-lex.europa.eu/eli/reg/2016/679/oj), retrieved 2026-11-06.
- **United Kingdom:** UK GDPR and Data Protection Act 2018 apply only when their territorial/material rules cover the relevant processing/controller. Current ICO employment-record guidance, retrieved 2026-11-06, says employment records should be limited to what is needed and workers have applicable rectification rights; it is regulator guidance and does not create one duration for all records. [ICO: Collecting and keeping employment records](https://ico.org.uk/for-organisations/uk-gdpr-guidance-and-resources/employment/employment-practices-and-data-protection-keeping-employment-records/collecting-and-keeping-employment-records).
- **United States:** 29 CFR § 1602.14 is a U.S. federal recordkeeping rule for covered employers and specified personnel/employment records, with generally one-year retention triggers and longer preservation for a pending charge/proceeding. Current eCFR text was retrieved 2026-11-06; applicability depends on employer coverage, record class, triggering event, exceptions, and proceedings. It is not a generic employee/contractor/profile retention period. [29 CFR § 1602.14](https://www.ecfr.gov/current/title-29/subtitle-B/chapter-XIV/part-1602/section-1602.14).
- **ILO references:** ISCO-08 classifies occupations by task/duties; ICSE-18 is a statistical classification of status in employment. They are international classification resources, not binding jurisdiction-specific employment-status determinations. Use the local legal test and facts where a classification conclusion is needed.

**Legal overstatement check:** no current scenario text requires a specific global legal response deadline or retention period. The cited GDPR comments are explicitly conditional. The 29 CFR period above is narrow and must not be read as a universal record schedule. Preserve records only under a scoped schedule/legal basis; a legal hold is not a generic automatic outcome and must be separately authorized under the applicable law and organization process.

## Record lifecycle plus processing handoffs

1. An engagement owner supplies approved details about identity, relationship, role, organization, manager, plus work location. A record owner checks that the information has a source to support its purpose.
2. An authorized workforce administrator creates or updates the profile. Each organization unit plus position should have a stable identifier with an accountable owner; these are generic data-quality proposals, not universal standards.
3. A change may affect payroll, benefits, reporting, access, timekeeping, or local filings. The owner routes only the needed information to each responsible process. A record update alone does not prove that those downstream processes completed.
4. A correction or disputed value goes to an authorized reviewer. Keep the prior value or decision evidence only where policy or law permits or requires it. Tell the worker the outcome through an appropriate channel.
5. At exit or when a purpose ends, the records owner reviews applicable retention rules, including legal holds. The record type, jurisdiction, plus purpose determine deletion, restriction, or archival.

The selected Gherkin keeps future-effective changes pending until their effective date; late past-effective corrections require an authorized reviewer, distinct decision/effective dates, and downstream review without automatic replay. Define consumer contracts and jurisdiction-specific restrictions before any payroll/access/legal reprocessing.

## Evidence plus change history

Useful evidence can include a value's source, submitter, approver, decision date, plus effective date. This is a proposed audit model, not a universal legal record format. Do not retain every prior value by default: personal data should serve a defined purpose under a lawful retention basis.

Occupation, engagement category, plus legal employment status are separate concepts. ILO ISCO-08 classifies occupations by tasks, duties. ILO ICSE-18 classifies status in employment; neither substitutes for a local legal test. [ILO ISCO-08](https://isco.ilo.org/en/isco-08/); [ILO ICSE-18](https://www.ilo.org/publications/international-classification-status-employment-icse-18-manual)

## Legal plus privacy duties

### European Union: personal data

Where the GDPR applies, Article 5 sets principles including accuracy, purpose limitation, data minimization, plus storage limitation. Articles 15–16 address access, rectification rights. Article 17 provides a right to erasure subject to exceptions; employment records are not automatically erased on request. Article 32 requires appropriate security measures based on risk. The regulation does not prescribe one workforce-profile schema, role model, or general employment-record retention period. Apply the law with jurisdiction-specific advice. [GDPR, Regulation (EU) 2016/679](https://eur-lex.europa.eu/eli/reg/2016/679/oj)

### United States: federal discrimination records

For records within covered U.S. federal equal-employment-opportunity rules, 29 CFR § 1602.14 generally requires covered employers to preserve specified personnel or employment records for one year from creation or the personnel action, whichever is later; termination records are generally retained for one year from termination. A charge or action can require preservation until final disposition. Coverage, exceptions, record scope, plus overlapping rules need legal review. This is not a general retention period for all workforce data. [29 CFR § 1602.14](https://www.ecfr.gov/current/title-29/subtitle-B/chapter-XIV/part-1602/section-1602.14)

Other recordkeeping duties may apply to payroll, tax, immigration, health, benefits, public-sector, or regulated work records. Identify the exact record, legal entity, jurisdiction, worker category, plus triggering event before documenting a period. Do not copy one jurisdiction's rule across the workforce.

## Access plus privacy design questions

- Give workers access to the information that applies to them, along with its request process; do not expose other workers' personal data.
- Limit administrator access to assigned duties. Sensitive categories, such as health data or identity evidence, may need separate permissions plus handling.
- Record each data share with payroll, access management, reporting, or an external authority. Confirm the purpose plus recipient authority first.
- Define how workers request access, correction, restriction, or deletion; explain how the organization marks disputed data plus communicates outcomes.
- Set retention rules by record category, jurisdiction, plus legal hold. Define deletion rules separately. The generic specification does not supply periods.

## Research limits

The sources establish process context plus selected legal duties. They do not verify software behavior, interfaces, automation, approval chains, audit-log design, integrations, service levels, or commercial entitlements. Research those behaviors with neutral user evidence before treating them as confirmed.