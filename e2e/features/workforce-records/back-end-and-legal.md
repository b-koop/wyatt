# Workforce records: processing plus legal boundaries

This section describes generic handoffs plus legal boundaries. It does not claim that any product supports these workflows. See the [capability map](../hr-erp/classification-map.md), [tag rules](../hr-erp/tags.md), plus [source register](../hr-erp/source-register.md).

## Record lifecycle plus processing handoffs

1. An engagement owner supplies approved details about identity, relationship, role, organization, manager, plus work location. A record owner checks that the information has a source to support its purpose.
2. An authorized workforce administrator creates or updates the profile. Each organization unit plus position should have a stable identifier with an accountable owner; these are generic data-quality proposals, not universal standards.
3. A change may affect payroll, benefits, reporting, access, timekeeping, or local filings. The owner routes only the needed information to each responsible process. A record update alone does not prove that those downstream processes completed.
4. A correction or disputed value goes to an authorized reviewer. Keep the prior value or decision evidence only where policy or law permits or requires it. Tell the worker the outcome through an appropriate channel.
5. At exit or when a purpose ends, the records owner reviews applicable retention rules, including legal holds. The record type, jurisdiction, plus purpose determine deletion, restriction, or archival.

A product specification must define whether changes are effective immediately or on a future date, identify who approves them, describe triggered downstream work, plus explain how a failed handoff is surfaced. Current sources do not establish those product behaviors.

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