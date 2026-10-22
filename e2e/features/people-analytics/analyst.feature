@lifecycle_active_work @platform_hris @process_analytics
Feature: Prepare workforce reports for authorized use


  # Sources: GDPR Articles 5, 25 (EU/EEA) https://eur-lex.europa.eu/eli/reg/2016/679/oj/eng/ ; ICO worker monitoring guidance (UK) https://ico.org.uk/for-organisations/uk-gdpr-guidance-and-resources/employment/monitoring-workers/data-protection-and-monitoring-workers
  @important @actor_people_ops @operation_review @jurisdiction_unknown @evidence_domain_reference @coverage_suggested
  Scenario: Select only measures needed for a stated reporting purpose
    Given a people analyst prepares a workforce report for a defined staffing question
    When the analyst selects measures for that report
    Then the report identifies its purpose. It excludes measures unnecessary for that purpose

  # Sources: U.S. Census Bureau confidentiality safeguards https://www.census.gov/about/policies/privacy/statistical_safeguards.html ; disclosure avoidance https://www.census.gov/topics/business-economy/disclosure/about.html
  @actor_people_ops @operation_review @jurisdiction_us @evidence_government_guidance @coverage_partial
  Scenario: Restrict a small-group result before sharing
    Given a workforce table contains a small cell that could reveal information about a worker
    When the analyst prepares the table for sharing
    Then the result is suppressed, combined, or otherwise protected before release
    And the analyst does not treat aggregation alone as proof that privacy risk is removed

  # Sources: GDPR Article 5(1)(d) (EU/EEA) https://eur-lex.europa.eu/eli/reg/2016/679/oj/eng/ ; ICO employment monitoring guidance (UK) https://ico.org.uk/for-organisations/uk-gdpr-guidance-and-resources/employment/monitoring-workers/data-protection-and-monitoring-workers
  @actor_people_ops @operation_update @jurisdiction_unknown @evidence_regulation @coverage_partial
  Scenario: Correct an inaccurate workforce measure
    Given a report contains a worker record that the responsible record owner has confirmed is inaccurate
    When the analyst refreshes the report after the correction
    Then the report reflects the corrected source information
    And the report owner can identify the period alongside its source

  # Source: GDPR Article 5(1)(a)-(d) (EU/EEA) https://eur-lex.europa.eu/eli/reg/2016/679/oj/eng/
  @actor_people_ops @operation_review @jurisdiction_unknown @evidence_regulation @coverage_partial
  Scenario: Resolve a disputed metric definition before release
    Given two report users use different documented definitions for workforce turnover
    When the analyst prepares a turnover report
    Then the report states the selected definition for the reporting period
    And the analyst flags the definition dispute for owner review rather than presenting the figures as directly comparable

  # Source: U.S. Census Bureau confidentiality safeguards https://www.census.gov/about/policies/privacy/statistical_safeguards.html
  @actor_people_ops @operation_export @jurisdiction_us @evidence_government_guidance @coverage_partial
  Scenario: Review a report export for disclosure risk
    Given an analyst can export a workforce report that contains detailed groups
    When the analyst prepares an export for a named audience
    Then the export contains only the fields required for that audience, with suitable detail
    And any disclosure controls applied to the export are visible to the analyst

  # Source: GDPR Articles 5, 32 (EU/EEA) https://eur-lex.europa.eu/eli/reg/2016/679/oj/eng/
  @actor_people_ops @operation_export @jurisdiction_unknown @evidence_regulation @coverage_partial
  Scenario: Deny an export when report access is not authorized
    Given an analyst lacks permission to export an identifiable workforce report
    When the analyst requests that export
    Then the export is denied
    And no report data appears in the denial notice

  # Sources: EEOC Uniform Guidelines Q&A (United States) https://www.eeoc.gov/laws/guidance/questions-and-answers-clarify-and-provide-common-interpretation-uniform-guidelines ; GDPR Article 22 (EU/EEA) https://eur-lex.europa.eu/eli/reg/2016/679/oj/eng/
  @actor_people_ops @operation_review @jurisdiction_unknown @evidence_regulation @coverage_partial
  Scenario: Avoid treating an aggregate trend as an individual employment decision
    Given a workforce report shows a group-level pattern but does not assess an individual worker
    When the analyst presents the report for review
    Then the report is presented as decision support rather than an individual decision
    And any proposed individual action receives applicable human review. It also receives legal review.
