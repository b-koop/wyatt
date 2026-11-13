@lifecycle_active_work @worker_contractor @platform_workforce
Feature: Contractor workforce records

  # ILO ICSE-18 is a classification reference, not a legal test; local law determines status.
  # https://www.ilo.org/publications/international-classification-status-employment-icse-18-manual
  @actor_contractor @process_workforce_record @operation_review @evidence_domain_reference @coverage_suggested
  Scenario: Review contractor profile details
    Given a contractor has an active workforce profile
    When the contractor reviews the profile
    Then the contractor can see worker-facing personal and engagement details
    And internal identifiers, manager and approval metadata, and restricted fields are not exposed
    And information needing correction is identifiable

  # Selected default: route correction requests to an authorized owner, consistent with the employee request flow.
  # https://eur-lex.europa.eu/eli/reg/2016/679/oj
  @actor_contractor @process_workforce_record @operation_amend @jurisdiction_unknown @condition_country_specific @evidence_regulation @coverage_partial
  Scenario: Request correction of inaccurate contractor information
    Given a contractor believes a personal detail in the workforce profile is inaccurate
    When the contractor submits a correction request with the accurate detail
    Then an authorized record owner can review the request
    And the contractor can see the request status while awaiting a decision

  # Use a generic unavailable response; any rights request is a separate, scoped process.
  # https://eur-lex.europa.eu/eli/reg/2016/679/oj
  @actor_contractor @process_access @operation_review @condition_permission_limited @evidence_regulation @coverage_partial
  Scenario: Avoid access to another contractor's profile
    Given a contractor is signed in to the workforce record service
    When the contractor requests another person's profile
    Then the other person's profile information is not disclosed
    And the response does not confirm whether that profile exists
