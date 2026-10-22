@worker_contractor
Feature: Contractor agreements
Contractor agreement steps are role-based process candidates. The agreement's legal label, approval sequence, signature sequence, work eligibility, plus payment model are not universal rules or verified product behavior.

  @lifecycle_recruitment @actor_people_ops @process_agreement @operation_create @coverage_suggested @jurisdiction_unknown
  Scenario: Prepare a contractor agreement for review
    # Research basis: generic human-capital process taxonomy only, not a product workflow. [APQC Cross-Industry PCF, Version 8.0](https://www.apqc.org/resource-library/resource-listing/apqc-process-classification-framework-pcf-cross-industry-pdf-13); [IRS worker classification](https://www.irs.gov/businesses/small-businesses-self-employed/independent-contractor-self-employed-or-employee)
    Given a people operations administrator is preparing a proposed contractor engagement
    When the administrator records the parties, scope, plus proposed compensation terms
    Then the proposed agreement can be reviewed before it is sent or signed; engagement classification remains subject to the actual relationship under applicable law.

  @actor_contractor @process_agreement @operation_review @coverage_suggested @jurisdiction_unknown
  Scenario: Review proposed contractor terms
    # Research basis: proposed terms with signatures depend on the agreement as well as jurisdiction. [15 U.S.C. § 7001](https://uscode.house.gov/us/usc/119-118/t15/s7001/)
    Given a contractor receives proposed terms for an engagement
    When the contractor reviews the scope alongside the compensation terms
    Then the contractor can identify whether a decision or response is pending; any signature sequence or effective date remains to be established.

  @lifecycle_change @actor_people_ops @process_agreement @operation_update @coverage_suggested @jurisdiction_unknown
  Scenario: Propose a change to contractor terms
    # Research basis: a change to proposed work terms is a generic process candidate, not a universal effect or approval rule. [APQC Cross-Industry PCF, Version 8.0](https://www.apqc.org/resource-library/resource-listing/apqc-process-classification-framework-pcf-cross-industry-pdf-13)
    Given the parties identify a proposed change to scope or compensation
    When a people operations administrator prepares the change for review
    Then the proposed change is distinguished from the existing terms; approval or signature requirements remain subject to the agreement under applicable law, as does effective timing.

  @actor_contractor @process_agreement @operation_amend @coverage_suggested @jurisdiction_unknown
  Scenario: Review conflicting contractor amendments
    # Research basis: agreement terms determine version priority; governing law determines amendment effect. [15 U.S.C. § 7001](https://uscode.house.gov/us/usc/119-118/t15/s7001/)
    Given a contractor receives two amendments with overlapping terms
    When the contractor compares the proposed amendments
    Then the conflicting terms alongside their versions are identifiable for review; neither amendment is treated as controlling solely because it is newer.

  @lifecycle_change @actor_contractor @process_agreement @operation_review @coverage_suggested @jurisdiction_unknown
  Scenario: Review a proposed contractor renewal
    # Research basis: renewal terms, including notice, depend on the agreement as well as applicable law; no universal renewal rule is established. [APQC Cross-Industry PCF, Version 8.0](https://www.apqc.org/resource-library/resource-listing/apqc-process-classification-framework-pcf-cross-industry-pdf-13)
    Given a contractor engagement has a stated end date
    When the contractor reviews a proposed renewal
    Then the proposed renewal is distinguishable from the current agreement; renewal or continuation is not implied by the review alone.

  @lifecycle_offboarding @actor_contractor @process_agreement @operation_terminate @coverage_suggested @jurisdiction_unknown
  Scenario: Review notice ending a contractor engagement
    # Research basis: termination rights, including notice, depend on the contract under jurisdiction-specific rules. [APQC Cross-Industry PCF, Version 8.0](https://www.apqc.org/resource-library/resource-listing/apqc-process-classification-framework-pcf-cross-industry-pdf-13)
    Given a contractor receives notice that an engagement may end
    When the contractor reviews the notice
    Then the notice is distinguishable from a completed legal determination; applicable notice, payment, or dispute rights remain subject to the agreement or law.
