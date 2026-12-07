@lifecycle_active_work @worker_unknown @platform_erp
Feature: Coordinate project work, capacity

  # Staffing plus task coordination are process proposals, not universal software behaviors.
  @actor_manager @process_projects @operation_assign @evidence_standard @coverage_suggested
  @important
  Scenario: Assign work within a confirmed capacity window
    Given a project task has an owner role, effort estimate
    And the task has a planned date range
    And a team member has confirmed capacity during that range
    When the project lead assigns the task to that team member
    Then the team member can see the task, expected effort
    And the member can see the dates
    And the project plan reflects the assigned capacity
    # https://www.iso.org/standard/74947.html

  @actor_manager @process_projects @operation_review @evidence_standard @coverage_partial
  Scenario: Resolve a resource conflict before confirming an assignment
    Given a team member is already committed beyond their recorded capacity for the same period
    When the project lead requests that team member for another project task
    Then the capacity conflict is visible before the assignment is confirmed
    And the project lead can leave the assignment pending or seek an authorized reallocation
    # https://www.iso.org/standard/74947.html

  @actor_manager @process_projects @operation_update @evidence_domain_reference @coverage_suggested
  Scenario: Reforecast work after a delivery delay
    Given a task owner reports that a dependency delay changes the forecast completion date
    When the project lead records the revised forecast
    Then affected milestones are marked for review
    And capacity needs are marked for review
    And the original plan remains distinguishable from the forecast
    # https://www.apqc.org/resource-library/resource-listing/apqc-process-classification-framework-pcf-cross-industry-pdf-13

  @actor_manager @process_projects @operation_approve @evidence_domain_reference @coverage_suggested
  Scenario: Request specialist capacity that is not available internally
    Given a project requires specialist work
    And no internal capacity is confirmed
    When the project lead requests external capacity at "North Plant"
    Then the request is routed to the authorized procurement or workforce process
    And the project does not represent an unapproved external commitment as assigned work
    # https://www.apqc.org/resource-library/resource-listing/apqc-process-classification-framework-pcf-cross-industry-pdf-13
