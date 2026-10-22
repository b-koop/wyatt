# Global workforce: edge cases, research gaps

The scenarios in this folder are generic proposed workflows, not confirmed behavior. The [capability map](../hr-erp/classification-map.md) plus [tag rules](../hr-erp/tags.md) give shared context. No evidence here proves that a provider performs a cross-border service.

| Case | Required observable response | Evidence boundary; research action |
|---|---|---|
| Worker reports an engagement label, but actual working facts suggest another status | Keep the label as reported; pause readiness, route facts to qualified local review. Do not silently reclassify. | ILO Recommendation No. 198 discusses facts of the relationship, but domestic tests differ. Identify the country plus applicable tests before specifying a decision. [ILO R198](https://www.ilo.org/resource/other/r198-employment-relationship-recommendation-2006) |
| Work location, residence, or responsible entity is missing or disputed | Mark the scope incomplete; request correction or escalate. Do not claim all relevant jurisdictions are known. | Determine the minimum fact set for each country plus subnational area. The UK source is UK-specific; it cannot fill other local gaps. [HMRC guidance](https://www.gov.uk/guidance/paying-employees-working-abroad) |
| Worker performs work in multiple countries or has a recurring travel pattern | Preserve the reported pattern, dates; route to local payroll, tax, social-security, immigration, employment reviewers as relevant. | EU coordination has specific multi-country rules; those cannot be generalized outside their scope. Confirm current rules plus competent authority for each location. [European Commission](https://employment-social-affairs.ec.europa.eu/policies-and-activities/moving-working-europe/eu-social-security-coordination/which-rules-apply-you_en) |
| Temporary assignment becomes longer, permanent, or materially different | Reopen the affected reviews before presenting the changed arrangement as approved; retain the earlier decision, its scope. | Posting duration plus host protections can matter under EU rules, among others. Research country-specific thresholds, notification duties rather than imposing a universal duration. [European Commission: posted workers](https://employment-social-affairs.ec.europa.eu/policies-and-activities/moving-working-europe/working-another-eu-country/posted-workers_en) |
| Work authorization or a required local review remains pending near the intended start | Show the missing condition, responsible owner; do not imply permission or readiness. Escalate through an agreed route. | Identify the destination's competent authority, permitted activities, processing times, employer duties. No immigration law source was established for a specific country here. |
| Payroll or local service handoff fails, is rejected, or receives no response | Keep the request pending or blocked; show which owner, action remain; notify the accountable organization contact; support reassignment or correction. | No source establishes a provider workflow, service availability, turnaround time, or recovery promise. Define accountable owners, escalation timing under each organization agreement. |
| Reviewers give conflicting decisions or rely on different facts | Show the conflict; preserve both decisions, assumptions; prevent a single unqualified status from appearing final. Route to the authorized decision owner. | Determine decision authority, escalation path, how advice is documented for each jurisdiction; do not resolve conflicts through product defaults. |
| Location changes after payroll, access, or onboarding work begins | Identify affected handoffs, request reassessment; do not overwrite prior records or assume downstream work is automatically corrected. | Map actual payroll, access, record owners; establish authorized correction steps. These dependencies are workflow proposals, not evidenced software behavior. |
| Worker withdraws the request or provides corrected dates | Record withdrawal or correction; notify affected reviewers; retain only records required for a defined lawful purpose. | Determine local retention, deletion, data-protection duties before setting retention periods. No universal period is supported here. |
| Qualified local review or reliable source is unavailable | Mark the relevant issue unknown; block any representation of legal approval; identify what specialist or official source is needed. | Research current regulator, statute, authority guidance, local professional advice. Never substitute generic guidance for a local conclusion. |

## Questions to resolve before implementation claims

- Which facts are required to distinguish temporary travel, regular multi-country work, relocation, a new local engagement?
- Who may submit or approve a request; what delegated authority applies to each legal entity?
- What status values distinguish administrative intake, operational readiness, pending local advice, legal approval?
- Which local parties can perform payroll or mobility work under what authority? What service agreement applies?
- What happens when local payroll cannot accept the arrangement or a required registration is late?
- What response deadlines, escalation contacts apply; who owns the case during absence or handoff failure?
- Which privacy notices, access restrictions, cross-border transfers, retention schedules, correction rights apply in each jurisdiction?
- Which source, review date must accompany each legal decision; how is a change in law or facts detected?

These require product, organization, local legal research. Do not turn an unanswered question into a business rule.
