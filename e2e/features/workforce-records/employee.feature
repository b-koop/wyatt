@lifecycle_active_work @worker_employee @platform_workforce
Feature: Employee workforce records

  # ILO ICSE-18 distinguishes employment status from occupation; this scenario documents a generic workflow, not legal status determination.
  # https://www.ilo.org/publications/international-classification-status-employment-icse-18-manual
  @id-workforce-012 @accepted @actor_worker @process_workforce_record @operation_review @evidence_domain_reference @coverage_suggested
  Scenario: Review the employee's own profile
    Given an administrator has explicitly linked the employee's Wyatt account to an active workforce profile
    When the employee reviews their own profile
    Then the employee can review their role, known work location, engagement category, occupation, and job title to identify details that need correction
    And internal profile and manager identifiers are not disclosed

  # GDPR Articles 15–16 support rights to access or rectify personal data in scope; the controller determines rights applicability, while circumstances shape the process.
  # https://eur-lex.europa.eu/eli/reg/2016/679/oj
  @id-workforce-013 @accepted @actor_worker @process_workforce_record @operation_amend @jurisdiction_unknown @condition_country_specific @evidence_regulation @coverage_partial
  Scenario: Ask to correct an inaccurate profile detail
    Given an employee believes a personal detail in the workforce profile is inaccurate
    When the employee submits a correction request with the accurate detail
    Then the request is available for review by an authorized record owner; the employee can see that it is awaiting a decision.

  # GDPR Article 16 supports rectification in applicable cases; it does not prescribe this particular workflow or its response time.
  # https://eur-lex.europa.eu/eli/reg/2016/679/oj
  @id-workforce-014 @accepted @actor_worker @process_workforce_record @operation_amend @jurisdiction_unknown @evidence_regulation @coverage_partial
  Scenario: Receive the outcome of a correction request
    Given an employee has submitted an occupation correction request
    When an authorized record owner approves the request because the supporting record confirms the value
    Then the employee can see that their occupation correction was accepted as "Human Resources Consultant" with decision reason "The supporting record confirms the value."
    And the authorized record owner can see the accepted decision and its reason.

  @id-workforce-015 @accepted @actor_worker @process_workforce_record @operation_amend @jurisdiction_unknown @evidence_regulation @coverage_partial
  Scenario: Receive a declined correction request
    Given an employee has submitted an occupation correction request
    When an authorized record owner declines the request because the supporting record does not confirm the value
    Then the employee can see that their occupation correction was declined
    And the employee can see the declined decision reason "The supporting record does not confirm the value."
    And the employee's occupation remains "Human Resources Specialist"
    And the authorized record owner can see the declined decision and its reason.

  # A rights request is separate from a normal permission change; timing follows configured jurisdiction-specific rules.
  # https://eur-lex.europa.eu/eli/reg/2016/679/oj
  @actor_worker @process_access @operation_review @jurisdiction_unknown @condition_permission_limited @evidence_regulation @coverage_partial
  Scenario: Request information that is not visible in the profile
    Given an employee cannot see a personal-data item they believe the organization holds
    And the applicable rights-request process is configured for the relevant jurisdiction
    When the employee submits an access request through that process
    Then the request is routed to an authorized privacy or records owner for identity and scope review
    And the employee can see that the request is awaiting an outcome
    And the employee receives an outcome without exposing another person's data
