# People analytics: processing, legal boundaries

This capability covers authorized workforce reporting, metric definition, aggregation, access, disclosure, correction, plus decision support. It does not claim that any system provides these workflows. See the [capability map](../hr-erp/classification-map.md), [tag system](../hr-erp/tags.md), plus [source register](../hr-erp/source-register.md).

## Processing handoffs

A responsible reporting process needs clear handoffs among the data owner, report owner, access owner, decision-maker. These are generic workflow proposals, not universal legal roles or proven software behavior.

1. Before selecting data, a report owner states the question, audience, purpose, period, population, metric definition.
2. Authorized data owners provide only relevant source information. They describe known gaps, timing, corrections.
3. The analyst checks coverage, freshness, definition, plus fitness for the stated purpose before calculating a measure.
4. The access owner confirms the audience, detail level. Small groups combined with report fields may create identification risk even when direct identifiers are absent.
5. The report states its definition, period, limitations, plus any suppressed or combined detail.
6. Before an export or external sharing, the owner checks the destination, recipient, fields, plus disclosure risk.
7. A decision-maker treats group-level results as evidence for review, not as a finding about a named person. A proposed individual decision needs a separate legal review of fairness.
8. A correction owner traces disputed inputs to their source. The owner identifies affected report periods. The report owner refreshes or flags affected results.

These handoffs are recommended safeguards. GDPR principles require purpose limitation, data minimisation, accuracy, storage limitation, plus integrity/confidentiality for covered processing in the EU/EEA. The exact lawful basis, notices, rights, plus applicable national rules depend on context. [GDPR Article 5](https://eur-lex.europa.eu/eli/reg/2016/679/oj/eng/).

## Privacy, lawful scope

- **EU/EEA:** GDPR Article 5 requires specified purposes, necessary data, accuracy, limited retention, plus appropriate security. Article 25 requires data protection by design, plus default protection. Article 32 requires security appropriate to risk. These duties apply within the Regulation's scope; they are not global rules. [GDPR Articles 5, 25, 32](https://eur-lex.europa.eu/eli/reg/2016/679/oj/eng/).
- **UK:** ICO guidance says worker monitoring must be necessary; monitoring must also be proportionate. Organizations should consider workers' privacy alongside their data protection rights. Its guidance interprets UK data protection law; check current law in context. [ICO monitoring workers](https://ico.org.uk/for-organisations/uk-gdpr-guidance-and-resources/employment/monitoring-workers/data-protection-and-monitoring-workers).
- **Aggregation is not anonymisation by default.** Small counts, rare roles, location, time period, overlapping tables can expose identities or sensitive attributes. The U.S. Census Bureau describes controls such as suppression, plus other disclosure safeguards for statistical releases. A Census method or threshold is not a universal HR rule. [Census statistical safeguards](https://www.census.gov/about/policies/privacy/statistical_safeguards.html); [Census disclosure avoidance](https://www.census.gov/topics/business-economy/disclosure/about.html).
- **Retention:** GDPR requires identifiable personal data not to be kept longer than necessary for its purpose, subject to applicable exceptions with safeguards. It does not set one universal retention period for people analytics. Determine the schedule from the purpose, jurisdiction, record type, plus other legal duties. [GDPR Article 5(1)(e)](https://eur-lex.europa.eu/eli/reg/2016/679/oj/eng/).
- **Automated decisions:** Under GDPR Article 22, a person has protections against certain decisions based solely on automated processing that produce legal or similarly significant effects, subject to specified exceptions with safeguards. This does not make every analytics report an automated decision. Confirm whether the system makes or materially determines an individual outcome. [GDPR Article 22](https://eur-lex.europa.eu/eli/reg/2016/679/oj/eng/); [ICO automated decisions in worker monitoring](https://ico.org.uk/for-organisations/uk-gdpr-guidance-and-resources/employment/monitoring-workers/what-do-we-need-to-do-if-we-use-monitoring-tools-that-use-solely-automated-processes).

## Discrimination, decision use

In the United States, EEOC's Uniform Guidelines address employment selection procedures, including adverse impact. Their scope includes procedures used to make employment decisions; they do not establish a universal rule for every descriptive report. A people metric that informs selection, promotion, or another employment decision may require separate review of its use, validity, plus effect. [EEOC Uniform Guidelines Q&A](https://www.eeoc.gov/laws/guidance/questions-and-answers-clarify-and-provide-common-interpretation-uniform-guidelines).

Recommended safeguards include documenting definitions, checking data quality, testing relevant group impacts where lawful, recording human review, plus limiting access to sensitive breakdowns. These are proposed controls, not blanket legal requirements across jurisdictions. Local discrimination, privacy, consultation, labor, recordkeeping rules need qualified review.

## Metric governance, records

Keep a versioned definition for each measure: numerator, denominator, population, exclusions, dates, worker categories, source, refresh time, plus accountable owner. This is a recommended way to make results interpretable. It is not a sourced universal software or legal requirement.

Maintain access decisions, report purpose, data lineage, corrections, export approvals, retention decisions only where justified. Keep the detail proportionate. Avoid collecting or retaining detail merely because it may be useful later. GDPR data minimisation, storage limitation support this boundary where GDPR applies. [GDPR Article 5](https://eur-lex.europa.eu/eli/reg/2016/679/oj/eng/).

## Evidence limits

The cited sources support scoped legal, privacy principles, not specific software behavior, metric formulas, suppression thresholds, or a complete global compliance design. See [edge cases plus research questions](edge-case.md).