@lifecycle_active_work @worker_contractor @platform_workforce
Feature: Contractor workforce records

  # ILO ICSE-18 is a classification reference, not a legal test; local law determines status.
  # https://www.ilo.org/publications/international-classification-status-employment-icse-18-manual
  @actor_contractor @process_workforce_record @operation_review @evidence_domain_reference @coverage_suggested
  Scenario: Review contractor profile details
    Given a contractor has an active workforce profile
    When the contractor reviews the profile
    Then the contractor can see the profile information available to them; any information needing correction is identifiable.

  # GDPR Articles 15, 16 establish access rights plus rectification rights in applicable cases; this workflow is a generic proposal.
  # https://eur-lex.europa.eu/eli/reg/2016/679/oj
  @actor_contractor @process_workforce_record @operation_amend @jurisdiction_unknown @condition_country_specific @evidence_regulation @coverage_partial
  Scenario: Request correction of inaccurate contractor information
    Given a contractor believes a personal detail in the workforce profile is inaccurate
    When the contractor submits a correction request with the accurate detail
    Then an authorized record owner can review the request; its status is visible to the contractor while awaiting a decision.

  # GDPR Articles 5, 32 support appropriate safeguards for personal data; neither prescribes one particular access-denial message.
  # https://eur-lex.europa.eu/eli/reg/2016/679/oj
  @actor_contractor @process_access @operation_review @condition_permission_limited @evidence_regulation @coverage_partial
  Scenario: Avoid access to another contractor's profile
    Given a contractor is signed in to the workforce record service
    When the contractor requests another person's profile
    Then the other person's profile information is not disclosed; an unavailable message appears to the contractor.
