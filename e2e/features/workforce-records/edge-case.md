# Workforce records: edge cases plus research gaps

See the [capability map](../hr-erp/classification-map.md), [tag rules](../hr-erp/tags.md), plus [source register](../hr-erp/source-register.md). The scenarios separate known legal principles from proposed product outcomes.

**Decision status:** the workforce items that require product-owner or legal-scope decisions are recorded in the [central blocked-item options](../blocked-item-options.md#workforce-records-profile-and-data-governance-decisions). Research reviewed 2026-11-06. The feature Gherkin remains unchanged for these unaccepted cases; recommendations are not approved behavior.

## Evidence-backed boundaries and decisions

- **Duplicate/conflict cases already accepted:** preserve their present outcomes and historic verification. A possible-match signal is not an identity determination; there is no established universal match key, rehire/concurrent-engagement rule, merge or rollback policy. The accepted conflict workflow does not establish precedence among worker-submitted, manager, organization, and source-system values. No legal authority reviewed here sets those product rules. The product owner must decide field-level source authority and merge/reversal policy before adding behavior beyond existing scenarios.
- **Effective dates:** the accepted future-effective and status-change outcomes remain unchanged. A separate unaccepted past-effective correction scenario remains blocked. No EU GDPR, UK data-protection, or U.S. federal personnel-record source reviewed here dictates a universal past-date workflow. The product owner must select whether past-effective date changes are permitted and who authorizes them; counsel must identify field/jurisdiction-specific consequences before any rule is stated.
- **Correction and access requests:** GDPR Article 16 and UK GDPR rectification rights apply only when the relevant jurisdictional/material scope covers processing. GDPR Articles 12–16 define scoped data-subject rights/handling and Article 12(3) contains the default one-month communication period for applicable requests, subject to extension and notice conditions. These laws do not specify this product's profile fields, approval interface, or deadlines worldwide. See [central decision table](../blocked-item-options.md#workforce-records-profile-and-data-governance-decisions) for the unaccepted contractor-correction and employee access-request flows.
- **Sensitive information:** GDPR Article 32 (applicable only when GDPR applies) requires appropriate security measures based on risk, not a fixed Wyatt role matrix. Rippling's current official permissions docs describe per-field permission classifications and sensitive-data access; they do not prescribe Wyatt's permissions or prove the same feature/entitlement is available in every tenant. Deel official profile-change help describes organization approval for changes and some verified-field restrictions, not a universal data access matrix.
- **Retention and holds:** GDPR storage limitation (since 25 May 2018, only within GDPR scope) does not set one employment-record period. U.S. 29 CFR §1602.14, current eCFR reviewed 2026-11-06, is restricted to covered employers and specified personnel/employment records, not all workforce data. The accepted scenario is only a review against a locally defined limit; it does not approve a delete, hold, or duration. Records owner/counsel must establish record category, applicable law, hold/release authority, and retention trigger before a period is configured.
- **Downstream updates and failures:** an accepted profile change does not prove that payroll, benefits, time, access, or reporting consumers have completed work. Rippling's public product marketing makes broad sync claims and Deel help covers some effective-dated worker updates; neither establishes a universal downstream-failure/retry contract. Keep the producer change distinct from each consumer result; the product owner and consuming domain owners must decide whether to add this behavior, with a named owner and explicit recovery state only where it is in actual feature scope.

**Vendor source quality:** current primary docs read directly on 2026-11-06: [Rippling employee data permissions](https://developer.rippling.com/documentation/rippling-platform/data-model/permissions), [Rippling HRIS API overview](https://developer.rippling.com/documentation/rest-api/guides/hris-getting-started), [Deel personal-detail edits](https://help.letsdeel.com/hc/en-gb/articles/21056314069265-How-Do-I-Update-My-Personal-Details), and [Deel profile-change requests](https://help.letsdeel.com/hc/en-gb/articles/21056381265041-How-Do-I-Request-Changes-to-My-Personal-Details). Vendor material describes vendor behavior, not legal duties or Wyatt requirements. NotebookLM's generated cross-vendor comparisons and user complaints are secondary leads only and were not relied upon as official evidence.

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