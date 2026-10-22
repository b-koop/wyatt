# Workflow & integration processing: legal notes

See the [capability map](../hr-erp/classification-map.md), [tag rules](../hr-erp/tags.md), plus the [source register](../hr-erp/source-register.md). These sources classify capabilities; they do not establish that a product supports them.

## Candidate processing path

A cross-area workflow may include intake, assignment, decision, authorization, transfer, receipt acknowledgement, reconciliation, plus exception handling. This is a generic process proposal based on APQC's customizable cross-industry process taxonomy. APQC does not prescribe product features or a universal routing sequence. [APQC Cross-Industry PCF, Version 8.0](https://www.apqc.org/resource-library/resource-listing/apqc-process-classification-framework-pcf-cross-industry-pdf-13)

For any implementation research, map the handoff from the source record through the authorized decision-maker to its recipient. Record step owners, approval criteria, receipt evidence. Do not infer a successful business action from a successful transmission. HTTP defines protocol semantics, not the recipient's business acceptance. [RFC 9110](https://www.rfc-editor.org/rfc/rfc9110.html)

## Processing, access & records

- Identify data owners, permitted purposes, record categories, source of truth, recipients, approvers, senders, receivers, reconcilers, correctors.
- Define whether a recipient may view, amend, retain, forward, or delete each transferred item. Apply least privilege; review access changes. NIST SP 800-53 includes control families for access management, audit, information protection; it provides a flexible catalog, not a mandate for one workflow. [NIST SP 800-53 Rev. 5](https://csrc.nist.gov/pubs/sp/800/53/r5/upd1/final)
- Keep a business-visible history of decisions, transfer attempts, acknowledgements, corrections, dispositions; limit access to authorized people. Determine exact record contents, retention period, deletion rules, legal-hold process from applicable law, contracts, policies; details remain unknown here.
- Define how each field is represented; state its meaning. Document schemas, code lists, units, time zones, effective dates, identifiers, version changes; review each item with relevant data owners. W3C guidance recommends descriptions of data, quality, vocabularies but does not establish specific business definitions. [W3C Data on the Web Best Practices](https://www.w3.org/TR/dwbp/)
- Specify acknowledgement rules; define reconciliation criteria. A transport-level response may not prove that a business record was accepted, reviewed, or acted on. Product-owner or partner evidence must define acknowledgement, timeout, retry, duplicate meanings. [RFC 9110](https://www.rfc-editor.org/rfc/rfc9110.html)
- Treat idempotency as an agreed business behavior. RFC 9110 defines which HTTP methods are idempotent in their intended effect; it does not guarantee duplicate protection for all requests or business transactions. [RFC 9110, Section 9.2.2](https://www.rfc-editor.org/rfc/rfc9110.html#section-9.2.2)
- Define pending-period limits, retry authority, correction authority, partial-completion reconciliation. These are proposed controls, not sourced product capabilities.

## Privacy & legal boundaries

The EU General Data Protection Regulation (GDPR) applies only when its territorial reach covers the activity, with its material-scope conditions also met. Its principles include purpose limitation, data minimisation, accuracy, storage limitation, integrity, confidentiality. It requires appropriate security measures. It sets duties for controllers; it sets duties for processors where those roles apply. It does not prescribe this workflow, a specific retry interval, a universal retention period, or a transfer acknowledgement. [GDPR, Articles 5, 28, 30, 32](https://eur-lex.europa.eu/eli/reg/2016/679/oj)

A personal-data breach may require notice to a supervisory authority under GDPR Article 33. This duty applies only when its conditions are met; observe the applicable deadline. A process specification must not decide whether a specific integration failure is a reportable breach. Organizations need incident assessment under applicable law, with qualified advice. [GDPR, Article 33](https://eur-lex.europa.eu/eli/reg/2016/679/oj)

No jurisdiction, data category, controller/processor relationship, cross-border transfer basis, sector rule, employment rule, or retention schedule is established for this generic capability. Confirm the actual entities, locations, data, contract, applicable law before asserting a legal duty. This material is not legal advice.

## Research gaps

Use authorized evidence from all participating parties to establish routing conditions, decision authority, data mapping, acknowledgement semantics, duplicate detection, retry limits, partial-failure behavior, permission revocation timing, audit records, monitoring, retention, recovery ownership. Check normal, denied, delayed, duplicate, malformed, partial-completion exchanges. Do not use a domain standard as proof that a particular system implements that behavior.
