# Recruiting: processing, legal boundaries

Recruiting spans workforce planning, candidate attraction, selection, offers, followed by a handoff into hiring. This folder describes generic process proposals, not guaranteed software behavior. See the [capability map](../hr-erp/classification-map.md), [tag system](../hr-erp/tags.md), [source register](../hr-erp/source-register.md).

## Processing handoffs

1. **Workforce need to requisition:** A hiring manager describes the need, role outcomes, location, together with proposed terms. Authorized reviewers decide whether the role, with its budget, may proceed. No universal approval chain is assumed. [CIPD workforce planning](https://www.cipd.org/en/knowledge/factsheets/workforce-planning-factsheet/)
2. **Approved requisition to vacancy:** A recruiter uses agreed role criteria to create vacancy information, accessible application steps, alongside a contact route. Organizations determine their own publication channels, with approval controls. [CIPD recruitment process](https://www.cipd.org/en/knowledge/tools/recruitment-process/)
3. **Application to assessment:** Candidate-provided information is associated with the vacancy. Recruiters, along with hiring managers, assess against job-related criteria; an organization must decide its own scoring, reviewer permissions, communication timing. [CIPD selection methods](https://www.cipd.org/en/knowledge/factsheets/selection-factsheet/)
4. **Selection to offer:** The decision, together with approved terms, passes to an authorized offer issuer. Offer acceptance, conditions, checks, cancellation rules vary by jurisdiction; employer practices also matter. This specification does not assume an offer is a contract or that a check is always lawful or required.
5. **Offer to hiring handoff:** Transfer only data needed to prepare the next hiring steps. Identify the recipient, purpose, record owner. UK ICO guidance says successful candidates' records should retain only information relevant to the employment relationship. [ICO recruitment guidance](https://ico.org.uk/for-organisations/uk-gdpr-guidance-and-resources/employment/recruitment-and-selection/)

## Permissions, privacy

- Limit candidate records to staff with a recruitment purpose. Restrict access to sensitive accommodation, medical, background-check, demographic information. Define access rules for local roles before implementation. UK ICO recruitment guidance covers access, security, retention; it is not a universal privacy law. [ICO recruitment guidance](https://ico.org.uk/for-organisations/uk-gdpr-guidance-and-resources/employment/recruitment-and-selection/)
- Provide privacy information covering collection purposes, access, recipients, retention, talent-pool use. Jurisdiction, along with processing context, determines the applicable lawful basis, candidate rights, notice timing. [ICO recruitment guidance](https://ico.org.uk/for-organisations/uk-gdpr-guidance-and-resources/employment/recruitment-and-selection/)
- Do not assume a universal retention period. In the UK, storage limitation means personal data should not be kept longer than necessary; retention needs a reason. Schedule regular reviews. [ICO storage limitation](https://ico.org.uk/for-organisations/uk-gdpr-guidance-and-resources/data-protection-principles/a-guide-to-the-data-protection-principles/storage-limitation/)
- For U.S. employers covered by EEOC rules, personnel/employment records generally have retention duties. Retention periods vary by employer type; exceptions vary by record. Relevant records may require preservation through final disposition of a charge or litigation. Check applicability against current rules; do not apply the general private-employer period globally. [EEOC selected recordkeeping obligations](https://www.eeoc.gov/employers/summary-selected-recordkeeping-obligations-29-cfr-part-1602); [EEOC recordkeeping requirements](https://www.eeoc.gov/employers/recordkeeping-requirements)
- In the UK, the ICO says unsuccessful-candidate records should not normally be kept beyond a claim limitation period absent a clear business reason; talent-pool retention needs a clear purpose, adequate notice, voluntary candidate choice. Check current guidance because it is under review. [ICO recruitment guidance](https://ico.org.uk/for-organisations/uk-gdpr-guidance-and-resources/employment/recruitment-and-selection/); [ICO storage limitation](https://ico.org.uk/for-organisations/uk-gdpr-guidance-and-resources/data-protection-principles/a-guide-to-the-data-protection-principles/storage-limitation/)

## Discrimination, accessibility

- U.S. federal employment discrimination laws cover hiring from recruitment through selection. Review job criteria, selection tools for discriminatory effects or lack of job-relatedness; exact obligations depend on law, employer coverage, circumstances. [EEOC prohibited employment policies/practices](https://www.eeoc.gov/prohibited-employment-policiespractices)
- Under the U.S. ADA, employers generally may not ask disability-related questions or require medical examinations before a conditional offer. They may ask whether an applicant can perform specific job functions, with or without reasonable accommodation. [EEOC pre-employment inquiries](https://www.eeoc.gov/pre-employment-inquiries-and-medical-questions-examinations)
- U.S. ADA guidance recognizes accommodation requests during application, as well as hiring. Keep accommodation requests confidential; treat medical information as confidential. The accommodation itself, including any undue-hardship assessment, is fact-specific. [EEOC reasonable accommodation guidance](https://www.eeoc.gov/laws/guidance/enforcement-guidance-reasonable-accommodation-and-undue-hardship-under-ada)
- Accessibility is not exhausted by providing an accommodation contact. Validate the application, assessments, communications, interview logistics against local accessibility duties while addressing candidate needs. Web accessibility standards can inform technical evaluation, but do not by themselves decide every employer's legal duty. [W3C WCAG 2.2](https://www.w3.org/TR/WCAG22/)

## Background checks, records
See [rejection and adverse-action research notes](./rejection-and-adverse-action-notes.md) for the source boundaries, proposed US/UK/EU flows, draft BDD examples and unresolved policy decisions for `@id-recruiting-006` and `@id-recruiting-008`.

Where a U.S. employer obtains an employment consumer report through a consumer reporting agency, the FCRA generally requires disclosure, written permission, pre-adverse notices, as well as adverse-action notices. This source does not establish a rule for employer-created searches or other jurisdictions. [FTC employment background checks](https://consumer.ftc.gov/articles/employer-background-checks-and-your-rights)

A recruiting record may include requisition approvals, vacancy version, applications, assessment evidence, decision, communications, accommodation handling, notices, any offer response. Applicable policy or jurisdiction determines which items must be collected, segregated, disclosed, or retained. Store an auditable explanation of consequential decisions only where appropriate, in a lawful manner; do not retain unnecessary sensitive detail.

## Unresolved research questions

- Which jurisdictions, employing entities are in scope, including state, provincial, local requirements?
- Who may open, approve, amend, publish, pause, or cancel a requisition? What happens when authority is absent?
- Which candidate data is required, optional, or prohibited at each stage? How are equal-opportunity monitoring fields separated from selection material?
- What accessibility standard applies to each channel, test, interview format? Which accommodation service levels apply?
- Which assessment instruments have evidence of validity for each job? What review handles adverse impact or candidate challenge?
- Which background checks are lawful, relevant for each position? Which notice, consent, dispute, adverse-action steps apply?
- What distinct retention periods, legal holds apply to applications, unsuccessful candidates, talent pools, accommodation records, successful-candidate handoffs?
- What should happen to candidate materials when a vacancy closes, is canceled, or is reposted?
- Which offer terms, approvals, expiration rules, withdrawal rights, pre-employment conditions apply locally?
