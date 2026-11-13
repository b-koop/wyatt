@lifecycle_active_work @worker_unknown @platform_erp
Feature: Coordinate project assets, operations

  # ISO 55000 is voluntary guidance unless adopted by applicable policy, contract, or law.
  @actor_production_ops @process_equipment @operation_assign @evidence_standard @coverage_suggested
  @important
  Scenario: Assign an available project asset
    Given an asset is recorded as available and suitable for a project task during a requested date range
    When the authorized operations owner assigns the asset to that task and date range
    Then the project team can see the asset, custodian, and intended use
    And the team can see the planned return or review date
    And the asset record shows the current project assignment
    And the assignment does not overlap another assignment for the same period
    # https://www.iso.org/standard/83053.html

  @actor_production_ops @process_equipment @operation_review @evidence_standard @coverage_partial
  Scenario: Keep an unavailable asset from being assigned
    Given a required asset is unavailable because it is already assigned or under maintenance
    When the operations owner reviews the project asset request
    Then the asset is not represented as available for the requested period
    And the project lead can see the constraint
    And the project lead can request an approved substitute or schedule change
    # https://www.iso.org/standard/83053.html

  @actor_manager @process_procurement @operation_approve @evidence_domain_reference @coverage_suggested
  Scenario: Request an asset that the organization does not hold
    Given a project requires an asset that is not in available organizational stock
    When the project lead submits an acquisition request
    Then the request is referred to the authorized procurement process with its project need
    And the referral includes the required date
    And no purchase or supplier commitment is implied before procurement approval
    # https://www.apqc.org/resource-library/resource-listing/apqc-process-classification-framework-pcf-cross-industry-pdf-13

  @actor_production_ops @process_equipment @operation_transfer @evidence_standard @coverage_suggested
  Scenario: Record an asset handoff between project custodians
    Given an assigned asset must move from one project custodian to another
    When the operations owner records the handoff
    Then the current custodian is visible
    And the handoff date is visible in the asset history
    And the prior custodian is no longer shown as the current custodian
    # https://www.iso.org/standard/83053.html

  @actor_customer @process_projects @operation_review @evidence_domain_reference @coverage_partial
  Scenario: Record incomplete acceptance without closing the deliverable
    Given a customer finds a required acceptance criterion unmet in a delivered project result
    When the customer records the acceptance decision
    Then the unmet criterion plus decision are visible to the project lead
    And the deliverable remains pending acceptance until an authorized resolution is recorded
    # https://www.iso.org/standard/74947.html
