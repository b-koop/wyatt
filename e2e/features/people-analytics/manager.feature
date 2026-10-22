@lifecycle_active_work @platform_hris @process_analytics
Feature: Use workforce reports responsibly


  # Source: GDPR Articles 5, 22 (EU/EEA) https://eur-lex.europa.eu/eli/reg/2016/679/oj/eng/ ; ICO worker monitoring guidance (UK) https://ico.org.uk/for-organisations/uk-gdpr-guidance-and-resources/employment/monitoring-workers/data-protection-and-monitoring-workers
  @important @actor_manager @operation_review @jurisdiction_unknown @evidence_regulation @coverage_partial
  Scenario: Use an authorized report for team planning
    Given a manager has permission to view an aggregated report for a defined staffing purpose
    When the manager reviews the report
    Then the manager sees the stated metric definition, reporting period, relevant data limitations
    And the report does not expose worker-level details the manager does not need

  # Source: U.S. Census Bureau confidentiality safeguards https://www.census.gov/about/policies/privacy/statistical_safeguards.html
  @actor_manager @operation_review @jurisdiction_us @evidence_government_guidance @coverage_partial
  Scenario: Receive a protected result for a small team
    Given a requested team breakdown could identify a worker because the group is small
    When the manager views the report
    Then the risky detail is suppressed or combined
    And the manager sees that the detail is unavailable because disclosure risk remains

  # Sources: EEOC Uniform Guidelines Q&A (United States) https://www.eeoc.gov/laws/guidance/questions-and-answers-clarify-and-provide-common-interpretation-uniform-guidelines ; GDPR Article 22 (EU/EEA) https://eur-lex.europa.eu/eli/reg/2016/679/oj/eng/
  @actor_manager @operation_review @jurisdiction_unknown @evidence_regulation @coverage_partial
  Scenario: Request review before using a report to make a consequential decision
    Given a manager proposes to use a workforce trend or automated score to make an individual employment decision
    When the manager submits the proposed use for review
    Then the report's scope is considered with its limitations before the decision
    And any applicable discrimination or automated-decision safeguards are identified
