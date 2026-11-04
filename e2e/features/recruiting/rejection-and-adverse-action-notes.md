# Rejection and adverse-action research notes

Research date: 2026-11-04. Related scenarios: `@id-recruiting-006` and `@id-recruiting-008` in [recruiter.feature](./recruiter.feature). Target markets: US, UK and EU employers.

These notes distinguish legal source boundaries from proposed Wyatt behavior. The additional Gherkin examples are **drafts for review**, not accepted scenarios or implemented behavior. No universal response period, retention period or permission to conduct a background check is assumed. Local legal validation is needed before enabling a policy for an employer and role. Broad market coverage cannot be established without the intended client mix.

## Source boundaries

| Source | Supported scope and limits |
|---|---|
| [FTC/EEOC employer background-check guidance](https://www.ftc.gov/business-guidance/resources/background-checks-what-employers-need-know) | US consumer-report procurement, pre-adverse process and final notice; anti-discrimination duties also apply to information from other sources. Not a global background-check procedure. |
| [FCRA §1681b(b)](https://www.govinfo.gov/content/pkg/USCODE-2024-title15/html/USCODE-2024-title15-chap41-subchapIII-sec1681b.htm) | General employment-report disclosure/authorization and provision of the report and prescribed rights summary before report-based adverse action. Reliance wholly or partly matters. The general provision does not set a universal five-day wait; specialized statutory exceptions need separate review. |
| [FCRA §1681m(a)](https://www.govinfo.gov/content/pkg/USCODE-2024-title15/html/USCODE-2024-title15-chap41-subchapIII-sec1681m.htm) | Final adverse-action notice includes reporting-agency details, agency non-decision statement, free-report and dispute rights; additional disclosures apply if a numerical credit score is used. A generic rejection email is insufficient. |
| [NYC Fair Chance guidance](https://www.nyc.gov/site/cchr/law/fair-chance-act.page) | For covered cases: conditional-offer sequencing, individualized analysis, disclosure, at least five business days from receipt of required materials, holding the position open and written final communication. Can reach criminal-history information obtained without a reporting agency. Coverage and exemptions require review. |
| [California Fair Chance resources](https://calcivilrights.ca.gov/fair-chance-act/) and [FAQ](https://calcivilrights.ca.gov/wp-content/uploads/sites/32/2022/11/Fair-Chance-Act-FAQ_ENG.pdf) | Covered conviction-based decisions require assessment, preliminary notice, response opportunity and final notice. At least five business days; qualifying accuracy challenges require an additional five business days. Confirm current regulations, receipt rules and local overlays when configuring. |
| [EEOC recordkeeping](https://www.eeoc.gov/employers/recordkeeping-requirements) | Covered employment records have retention and claim-preservation duties. Does not establish universal rejection-reason or candidate-notice requirements. |
| [ICO pre-employment vetting guidance](https://ico.org.uk/for-organisations/uk-gdpr-guidance-and-resources/employment/recruitment-and-selection/pre-employment-vetting-of-candidates/) | UK vetting must be justified and proportionate; criminal-offence processing needs a lawful basis plus official/legal authority. Check process differs across UK nations. Sensitive source material and outcome records need distinct retention treatment. Recruitment guidance is under review following the Data (Use and Access) Act 2025. |
| [EU GDPR](https://eur-lex.europa.eu/eli/reg/2016/679/oj/eng), Articles 5, 6, 10, 22 and 88 | Purpose limitation, minimization, storage limitation, lawful basis, criminal-offence restrictions and significant solely automated decisions. Member-state employment rules matter; consent alone does not satisfy Article 10. |
| [CNIL recruitment guide](https://www.cnil.fr/fr/le-guide-du-recrutement), criminal-record section updated May 2026 | French example of national restrictions: criminal-record collection generally needs a specific authorizing provision and a necessary connection to the role. Not evidence of an EU-wide checking permission. |
| [ICO March 2026 automation update](https://ico.org.uk/about-the-ico/media-centre/news-and-blogs/2026/03/automated-decisions-can-streamline-the-hiring-process-with-the-right-safeguards-in-place/) | UK automation law has changed; do not copy EU Article 22 restrictions into the UK policy unchanged. Transparency and safeguards remain relevant. |

## Proposed shared behavior

- Keep the selection decision, candidate communication and record retention distinct. An unsuccessful application can still have an unresolved final-notice obligation; closing it must not conceal that obligation or claim that delivery succeeded.
- A report flag or elapsed deadline does not itself reject a candidate. An authorized person reviews relevant evidence and candidate responses before finalizing. Meaningful human review is the proposed initial product policy, not a claim that every market prohibits all automated rejection.
- Apply maintained, reviewed policies to the employer, role, hiring stage, check type and relevant locations. Unknown applicability requires review. Do not infer a complete policy from the organization's address or a single country selector.
- Configure each obligation's trigger, required documents, response interval, receipt assumptions, business calendar, time zone and extension rules. Combine applicable duties explicitly rather than taking the longest duration and assuming that satisfies every process.
- Retain the notice contents/version, report version relied on where lawful, decision-maker, dates, responses and review outcome as appropriate. Evidence of a send attempt is distinct from evidence of receipt. Preserve scoped claim records under `@id-recruiting-009`; do not use a hold to justify unrelated reuse.
- Restrict raw reports and sensitive responses to designated reviewers. Ordinary hiring staff may see a sufficient decision explanation without seeing all underlying sensitive material. Internal reasons remain personal data and are not automatically exempt from access rights.
- Ordinary rejection need not enter the US adverse-action process when no report or other locally regulated ground influenced it. Changing a reason label must not bypass safeguards for evidence actually relied on.

## Flows for id-recruiting-006

The existing accepted scenario covers starting the US process. The following proposed examples cover prevention, recovery and completion. Numeric periods below belong to the stated applicable policy, not a global default.

```gherkin
Feature: Review a proposed background-check rejection

  Scenario: Keep a rejection pending during the candidate response period
    Given a candidate has received the required pre-adverse materials
    And the applicable response period has not ended
    When a recruiter attempts to finalize the report-based rejection
    Then the application remains pending
    And the recruiter can see the response deadline and the outstanding review

  Scenario: Require recovery when pre-adverse materials cannot be delivered
    Given a proposed report-based rejection requires pre-adverse materials
    When delivery of those materials fails
    Then the recruiter can see that delivery failed and recovery is required
    And the application remains pending
    And the failed attempt does not count as candidate receipt

  Scenario: Review a candidate's correction before finalizing rejection
    Given a candidate has challenged a report during the response period
    And the candidate has supplied a corrected report for review
    When a recruiter attempts to finalize rejection before that review is complete
    Then the application remains pending
    And the recruiter can see which candidate response requires review

  Scenario: Resume consideration when corrected evidence removes the concern
    Given a corrected report shows that the disqualifying record belongs to another person
    And no other reason for rejection has been recorded
    When the authorized reviewer accepts the correction
    Then the candidate remains under consideration
    And the reviewer can see that the proposed rejection was withdrawn
    And no final rejection notice is issued

  Scenario: Keep a California case pending during a required extension
    Given a candidate is covered by the California Fair Chance Act
    And within the initial response period the candidate disputes the report's accuracy
    And the candidate states that they are taking specific steps to obtain supporting evidence
    And the additional five-business-day response period has not ended
    When a recruiter attempts to finalize the conviction-based rejection
    Then the application remains pending
    And the recruiter can see the extended response deadline

  Scenario: Preserve the NYC opportunity during the response period
    Given a candidate is covered by the NYC Fair Chance process
    And the candidate has received the criminal-history inquiry and Fair Chance analysis
    And the required response period has not ended
    When a recruiter attempts to permanently fill that candidate's prospective position with another person
    Then that permanent placement is blocked
    And the recruiter can see that the position must remain open during the response period

  Scenario: Issue the final US report-based adverse-action notice
    Given the required pre-adverse materials have been provided
    And all applicable response periods and extensions have ended
    And an authorized reviewer has considered the candidate's responses
    And that reviewer has upheld the proposed report-based rejection
    When the recruiter issues the final adverse-action notice
    Then the candidate receives the final decision and the reporting agency's contact details
    And the notice explains that the agency did not make the decision and cannot give its reasons
    And the notice explains the right to dispute the report with that agency
    And the notice explains the right to request a free report from that agency within 60 days
```

The final-notice example assumes no numerical credit score was used; score disclosures and additional local contents require separate examples. California and NYC examples supplement the US federal process where both apply. UK/EU examples below are separate vetting safeguards, not extensions of the FCRA.

```gherkin
  Scenario: Require review before using criminal-record information without an established legal basis
    Given a UK or EU candidate is being considered for a role
    And the employer has not established legal authority to process criminal-record information for that role
    When a recruiter attempts to request a criminal-record check
    Then the request is blocked pending legal review
    And the recruiter can see that the lawful basis and criminal-record processing authority must be established

  Scenario: Require review when the applicable rejection process is unresolved
    Given a proposed background-check rejection has unresolved jurisdiction or employer coverage
    When a recruiter attempts to finalize the rejection
    Then the application remains pending legal review
    And the recruiter can see which applicability questions remain unresolved
```

## Flows for id-recruiting-008

The refined accepted scenario describes a shared product control. Its earlier US regulation tag overstated what the EEOC recordkeeping source established; the scenario is now marked as a suggested product workflow. Its existing ID and accepted status are preserved.

```gherkin
Feature: Close an unsuccessful application with accountable communication

  Scenario: Prevent closure from bypassing a required response or review
    Given an application has an incomplete required pre-decision response or review
    When a recruiter attempts to close it as unsuccessful
    Then the application remains pending
    And the recruiter can see which obligation prevents closure

  Scenario: Record an ordinary rejection without starting a report-based process
    Given an authorized decision-maker has recorded insufficient evidence of an essential role criterion
    And no consumer report or other ground requiring a special rejection process influenced the decision
    And the applicable policy permits the final decision
    When a recruiter closes the application as unsuccessful
    Then authorized hiring staff can see the reason and supporting assessment evidence
    And no US pre-adverse notice is issued
    And the candidate communication follows the applicable ordinary-outcome policy

  Scenario: Keep a failed final notice visible after the decision is final
    Given an application has a final unsuccessful decision
    And a required final notice has been issued for delivery
    When delivery of that notice fails
    Then authorized hiring staff can still see the final decision
    And those staff can see that the notice failed and requires follow-up
    And the notice is not shown as delivered or received

  Scenario: Restrict the source report when sharing a decision explanation
    Given a hiring manager may read the application decision
    And that manager is not permitted to read the background report
    When the manager reviews the unsuccessful application
    Then the manager can see the permitted decision explanation and notice status
    And the manager cannot read the report or restricted candidate responses

  Scenario: Prevent someone without decision authority from finalizing rejection
    Given a staff member may view an application but may not finalize selection decisions
    When that staff member attempts to finalize the rejection
    Then the application decision remains unchanged
    And the staff member is told that an authorized decision-maker is required
```

## Decisions still needed before implementation

1. **Supported profiles:** Which US states/cities, UK nations and EU member states launch first? Who validates coverage, sector exemptions, remote-work applicability and future legal changes?
2. **Decision authority:** Who may propose, review, uphold, reverse or correct a rejection? Is independent review required for particular cases? How are unexpected prohibited or irrelevant records excluded?
3. **Candidate route:** Define accessible response channels, named case ownership, alternative delivery and receipt/deemed-receipt evidence. A portal access log alone does not settle every legal receipt requirement.
4. **Timing and disputes:** Specify calendars, receipt rules, deadline boundaries, late responses, pending agency disputes and extensions. Do not equate the agency's reinvestigation timetable with a universal employer waiting period. Define how changed reports or decision grounds affect notices and response periods.
5. **Communication completion:** Specify when each final notice is due, permitted channels, required local contents and escalation. Closure may preserve a notice obligation but cannot excuse sending it late.
6. **Retries and changes:** Define repeat submissions, duplicate notices, corrected recipient details, delivery retries and policy changes during an open case. Proposed invariant: repeating the same request must not create another final decision or reset a response period silently.
7. **Retention and privacy:** Approve record-type schedules, scoped legal holds, lawful provider access and international transfers, access/correction requests and separate talent-pool purposes. Extending `@id-recruiting-009` to these records needs explicit coverage.
8. **Automation:** Initial proposal is meaningful human final review. Any automated rejection needs separate jurisdiction-specific assessment; these examples do not establish compliance with AI-specific laws.

## Specification and implementation boundary

Promote reviewed drafts into service-level `.feature` scenarios with stable unique IDs and jurisdiction/evidence tags supported by the tag catalogue. The fenced examples intentionally have no new accepted IDs. UK/EU country-specific timing and notice requirements remain research questions rather than invented global rules.

These changes document behavior only. Implemented business decisions belong in the recruiting module and service layer, with organization-scoped access and `Result` failures. Web screens present the decision and outstanding obligations; they must not be the sole enforcement point. Cross-module effects use the outbox. Add service-level steps when implementing the flows, and browser scenarios only for UI-specific behavior.
