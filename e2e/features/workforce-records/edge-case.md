# Workforce records: edge cases plus research gaps

See the [capability map](../hr-erp/classification-map.md), [tag rules](../hr-erp/tags.md), plus [source register](../hr-erp/source-register.md). The scenarios separate known legal principles from proposed product outcomes.

## Duplicate or conflicting records

A likely duplicate may represent one person with variant names, a rehire, two concurrent engagements, or two people with similar details. No cited domain source defines a universal matching key or merge policy. Keep records separate until an authorized owner resolves identity; preserve a clear source plus decision trail where lawful. Research how users compare candidates, prevent accidental merges, reverse an incorrect merge, plus reconcile downstream records.

Conflicts can arise when a worker, manager, legal entity, or source system supplies different values. There is no universal precedence order. Define by field which source is authoritative, who can decide, whether the disputed value is flagged, plus which downstream changes wait for resolution.

## Late plus future-dated changes

A future-dated change can be approved before its effective date. These are proposed workflow needs, not established universal system behaviors. Research whether the record shows decision dates, effective dates; how a past date correction is reviewed; whether payroll, access, reporting, or local compliance work is retriggered.

A location change may change tax, labor, privacy, or work-authorization requirements. Do not treat a location update as evidence that legal review or required downstream updates completed. Determine the relevant jurisdiction plus responsible reviewer.

## Wrong access plus data disclosure

A mistaken permission can expose information or block a legitimate task. GDPR Article 32 requires appropriate security measures when the GDPR applies; it does not prescribe a specific workforce permission matrix. [GDPR](https://eur-lex.europa.eu/eli/reg/2016/679/oj)

Product questions:

- Can an administrator see only assigned organizational records?
- Are sensitive records separated from general profile details?
- What does a denied user see? Can they request access?
- How are access grants reviewed, corrected, or removed after a role change or exit?
- How does the organization investigate suspected disclosure, then respond?

Avoid recording sensitive details in general notes unless a defined purpose exists; limit access to authorized roles. The appropriate safeguards depend on the data, along with its context.

## Correction requests plus disputed data

GDPR Articles 15, 16 address access plus rectification rights in applicable cases. Article 16 does not create a single product-specific correction workflow or response timeline. Article 17 has exceptions, so a correction or erasure request does not mean automatic deletion. [GDPR](https://eur-lex.europa.eu/eli/regulation/2016/679/oj)

Research the request route, identity checks, owner, evidence standard, response deadlines by jurisdiction, plus appeal route. Also research handling when facts remain disputed. Specify whether the record is corrected, supplemented, restricted, or retained under an applicable exception. Do not invent deadlines or automatically overwrite historical evidence.

## Retention, exit, plus legal holds

There is no single retention period for all workforce records. GDPR storage limitation applies where the GDPR governs, but period setting depends on purpose plus legal obligations. U.S. 29 CFR § 1602.14 sets retention duties for specified records within its scope, plus a preservation rule for pending proceedings; it is not a universal workforce-data schedule. [GDPR](https://eur-lex.europa.eu/eli/reg/2016/679/oj); [29 CFR § 1602.14](https://www.ecfr.gov/current/title-29/subtitle-B/chapter-XIV/part-1602/section-1602.14)

Research record categories, applicable jurisdictions, legal holds, worker notices, deletion or anonymization, access after exit, backups, plus evidence that disposal occurred. Never infer retention from an example in another jurisdiction.

## Other boundary plus recovery cases

- **Incomplete organization setup:** What required parent, legal entity, or owner information blocks assigning a position?
- **No manager or vacant position:** Can the record represent a vacancy or an intentionally unassigned reporting line without inventing a person?
- **Rehire or concurrent engagements:** Does the organization link a new relationship to an existing person while preserving distinct periods, along with distinct terms?
- **Unavailable downstream recipient:** Is a change visibly pending, retried by an owner, or escalated? No source here establishes a recovery contract.
- **Incorrect effective date:** Who can amend a past or future date? How are payroll decisions reviewed? How are access decisions reviewed?
- **Contractor status dispute:** Which qualified reviewer assesses jurisdiction-specific status? How are occupation data kept distinct from contract data during review?

These are unresolved product questions. The assigned specifications mark generic candidate behaviors as suggested or partial rather than claiming confirmed platform support.