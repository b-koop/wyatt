# Recruiting edge cases, research gaps

These cases identify behavior questions, not universal rules. Confirm local law, approved policy, role-specific requirements before turning any proposed behavior into a product commitment. See the [capability map](../hr-erp/classification-map.md), [tag system](../hr-erp/tags.md), [source register](../hr-erp/source-register.md).

## Vacancy, requisition

- **Approval expires or changes:** Define what happens if budget, location, title, or reporting line changes after approval or publication. Should candidate applications remain open, pause, or require a revised vacancy?
- **Duplicate or replacement requisition:** Determine whether a replacement role reuses a requisition or creates a distinct decision record. Avoid silent candidate transfer between roles.
- **Vacancy canceled or frozen:** Decide who communicates the change, which application states candidates see, which records remain subject to retention duties.
- **No approved pay range or criteria:** Establish what must block publication; identify who can authorize an exception. Local pay-transparency rules vary. Research each location before making salary display behavior mandatory.

## Application, communication

- **Incomplete application or lost submission:** Define required fields, how candidates correct errors, whether a candidate receives a clear receipt. Avoid assuming every field is necessary.
- **Duplicate applications:** Decide how recruiters distinguish duplicate submissions from applications to distinct jobs without silently overwriting candidate-provided information.
- **Deadline, time zone:** Specify the vacancy's closing time, including the applicable time zone, candidate-visible deadline, together with behavior during an interruption. Jurisdiction-specific deadlines may apply to certain processes.
- **Candidate asks for deletion or access:** Determine applicable rights, exceptions, identity checks, response deadlines, along with any record-preservation duty. UK ICO principles do not supply a universal process for all jurisdictions. [ICO recruitment guidance](https://ico.org.uk/for-organisations/uk-gdpr-guidance-and-resources/employment/recruitment-and-selection/)
- **Talent-pool invitation:** Clarify whether separate permission or another lawful basis applies, how the purpose, retention period are disclosed, how the candidate withdraws. UK ICO guidance recommends a genuine choice for future-vacancy retention. [ICO employment practices code supplementary guidance](https://ico.org.uk/media2/okxlxi44/employment_practice_code_supplementary_guidance.pdf)
- **Communication failure:** Decide how a recruiter sees undelivered interview, outcome, or offer notices; define how candidates can contact a person through an alternate route.

## Assessment, selection

- **Criteria change mid-process:** Define whether all candidates are reassessed under the same criteria, notified of a material change, or given a new assessment opportunity. Preserve the reason, authorization.
- **Tie or conflicting panel scores:** Establish decision authority; review evidence without inventing a default scoring formula.
- **Assessment unavailable or inaccessible:** Provide an accessible alternative or recovery path that measures relevant requirements; verify local duties, assessment validity. U.S. ADA accommodation guidance covers selection procedures but leaves individualized circumstances. [EEOC reasonable accommodation guidance](https://www.eeoc.gov/laws/guidance/enforcement-guidance-reasonable-accommodation-and-undue-hardship-under-ada)
- **Candidate disputes a score or asks for feedback:** Define what may be shared, who reviews the evidence, how a correction is recorded. Do not promise feedback universally.
- **Automated or vendor-provided assessment:** Identify information used, human review, candidate notice, accommodations, validation, appeal routes, applicable automated-decision laws. These obligations vary by jurisdiction; evidence is needed before specifying behavior.
- **Potentially discriminatory criterion or outcome:** Define escalation, with review before a final decision. U.S. EEOC guidance prohibits covered discriminatory hiring practices; legal application depends on facts, coverage. [EEOC prohibited employment policies/practices](https://www.eeoc.gov/prohibited-employment-policiespractices)

## Accommodation, sensitive data, checks

The [rejection and adverse-action notes](./rejection-and-adverse-action-notes.md) develop the report-dispute, notice-failure, jurisdiction-review and closure-blocking flows below into draft BDD examples for `@id-recruiting-006` and `@id-recruiting-008`.

- **Accommodation request near the selection date:** Decide how to pause or reschedule fairly, who can see request details, how the candidate learns the outcome. The U.S. ADA process is not a global rule. [EEOC reasonable accommodation guidance](https://www.eeoc.gov/laws/guidance/enforcement-guidance-reasonable-accommodation-and-undue-hardship-under-ada)
- **Medical information shared unsolicited:** Determine how staff restrict access, avoid using irrelevant information in selection, securely manage the record. U.S. pre-offer inquiry rules have specific limits. [EEOC pre-employment inquiries](https://www.eeoc.gov/pre-employment-inquiries-and-medical-questions-examinations)
- **Background report is inaccurate or delayed:** Define candidate notification, time to dispute, review responsibility, how the decision pauses. For U.S. FCRA-covered reports, pre-adverse action steps include a report, rights summary before a final adverse decision. [FTC employment background checks](https://consumer.ftc.gov/articles/employer-background-checks-and-your-rights)
- **Check result is legally restricted or irrelevant:** Research local limits on criminal, credit, other checks; do not assume a check is necessary for every role.
- **Legal hold conflicts with deletion request:** Establish qualified review, scoped preservation, access limitation, candidate communication for the relevant jurisdiction. Do not equate a preservation duty with permission to reuse the data.

## Offer, hiring handoff

- **Offer expires or terms change:** Define candidate-visible expiry, authorized revisions, whether an accepted offer can be amended or withdrawn. Legal effect, required terms vary by jurisdiction.
- **Candidate declines, reneges, or does not respond:** Decide how status, communications, requisition availability change; avoid automatic rejection of another candidate without an authorized decision.
- **Conditional check fails:** Define review, notice routes, including any right to correct source information. In U.S. consumer-report cases, distinguish pre-adverse notice from final adverse action. [FTC employment background checks](https://consumer.ftc.gov/articles/employer-background-checks-and-your-rights)
- **Selected candidate needs hiring accommodation or privacy boundary:** Determine which details the hiring team needs, which remain restricted; transfer only what is necessary for the next process.
- **Candidate accepts but start is delayed:** Decide whether requisition status, offer conditions, candidate communications change; identify who owns the transition to hiring.

## Research actions

1. Select target hiring jurisdictions; map current discrimination, privacy, accessibility, pay-transparency, background-check, retention rules.
2. Interview recruiting, hiring, legal, privacy, accessibility, candidate-support stakeholders about approval authority, exception ownership.
3. Test application, assessment flows with assistive technology; include candidates requesting accommodations. Document barriers, accessible alternatives.
4. Define the selection evidence model; test it with real role criteria while reviewing fairness, job relevance.
5. Map data recipients, processors, retention schedules, deletion, legal holds, exact handoff to hiring for each jurisdiction.
