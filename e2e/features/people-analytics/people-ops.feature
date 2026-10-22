@lifecycle_active_work @platform_hris @process_analytics
Feature: Govern workforce report access, data quality


  # Sources: GDPR Articles 5, 25, 32 (EU/EEA) https://eur-lex.europa.eu/eli/reg/2016/679/oj/eng/ ; ICO worker monitoring guidance (UK) https://ico.org.uk/for-organisations/uk-gdpr-guidance-and-resources/employment/monitoring-workers/data-protection-and-monitoring-workers
  @important @actor_people_ops @operation_assign @jurisdiction_unknown @evidence_regulation @coverage_partial
  Scenario: Give report access only for an authorized work purpose
    Given a workforce report includes personal data when a user requests access
    When the access owner reviews the request
    Then access is granted only when the user's role, considered alongside the stated purpose, justifies the report detail
    And the access decision is recorded for later review

  # Sources: GDPR Article 5(1)(d) (EU/EEA) https://eur-lex.europa.eu/eli/reg/2016/679/oj/eng/ ; EEOC Uniform Guidelines Q&A (United States) https://www.eeoc.gov/laws/guidance/questions-and-answers-clarify-and-provide-common-interpretation-uniform-guidelines
  @actor_people_ops @operation_update @jurisdiction_unknown @evidence_regulation @coverage_partial
  Scenario: Route a disputed source record for correction
    Given a worker disputes information that feeds a workforce report
    When the people operations owner reviews the dispute
    Then the owner identifies the responsible source-record owner
    And affected reports are marked for refresh or review while the dispute remains unresolved

  # Source: GDPR Articles 5(1)(e), 17 (EU/EEA) https://eur-lex.europa.eu/eli/reg/2016/679/oj/eng/
  @actor_people_ops @operation_review @jurisdiction_unknown @evidence_regulation @coverage_partial
  Scenario: Apply a documented retention rule to analytics data
    Given a workforce analytics dataset has a defined purpose, with a retention rule
    When the dataset reaches the end of its approved retention period
    Then the responsible owner reviews deletion or continued retention under the applicable legal basis, with safeguards
    And any approved exception has a documented reason alongside its review date

  # Sources: GDPR Article 22 (EU/EEA) https://eur-lex.europa.eu/eli/reg/2016/679/oj/eng/ ; ICO solely automated decisions guidance (UK) https://ico.org.uk/for-organisations/uk-gdpr-guidance-and-resources/employment/monitoring-workers/what-do-we-need-to-do-if-we-use-monitoring-tools-that-use-solely-automated-processes
  @actor_people_ops @operation_review @jurisdiction_unknown @evidence_regulation @coverage_partial
  Scenario: Review a proposed solely automated workforce decision
    Given a proposed workforce decision may be made solely by automated processing, with significant effects on a person
    When the decision owner assesses the proposed use
    Then the owner identifies whether local law restricts the decision
    And any required human review, opportunity to express a view, contest route are specified before use
