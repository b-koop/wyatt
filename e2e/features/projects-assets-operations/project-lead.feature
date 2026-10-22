@lifecycle_active_work @worker_unknown @platform_erp
Feature: Plan, govern project work

  # Generic process candidate. ISO 21502 describes project management guidance, not software behavior.
  @actor_manager @process_projects @operation_create @evidence_standard @coverage_suggested
  @important
  Scenario: Approve a project plan with a defined scope
    Given a project proposal names its intended outcome, deliverables, owner, milestones
    And the proposal includes a cost estimate
    When the project lead submits the plan for approval
    Then the approver can review the scope, schedule, resource needs, cost
    And the approver can review the assumptions
    And the project remains unapproved until an authorized approver records a decision
    # https://www.iso.org/standard/74947.html

  @actor_manager @process_projects @operation_amend @evidence_standard @coverage_suggested
  Scenario: Route a proposed scope change for impact review
    Given an approved project has a baseline scope
    And the project has a requested additional deliverable
    When the project lead records the proposed scope change
    Then the change is distinguishable from the approved baseline
    And impacts on schedule, capacity, cost, risk, as well as acceptance are available for decision
    And no changed baseline is implied before approval
    # https://www.iso.org/standard/74947.html

  @actor_manager @process_projects @operation_review @evidence_standard @coverage_suggested
  Scenario: Escalate a risk beyond the project lead's authority
    Given a project risk exceeds the recorded tolerance or the lead's decision authority
    When the project lead escalates the risk
    Then the responsible governance role receives the risk, impact, owner
    And the role receives the requested decision
    And the risk remains open until an authorized disposition is recorded
    # https://www.iso.org/standard/31000.html

  @actor_approver @process_projects @operation_approve @evidence_domain_reference @coverage_suggested
  Scenario: Decide a budget exception before further commitment
    Given forecast project cost exceeds the approved budget
    When the budget approver records an exception decision
    Then the approved amount, decision, rationale, including its effective date, are visible to the project lead
    And a rejected or pending exception does not appear as approved funding
    # https://www.gao.gov/products/gao-20-195g

  @actor_manager @process_projects @operation_track @evidence_standard @coverage_suggested
  Scenario: Review a milestone that has passed its target date
    Given a project milestone has a target date
    And it remains incomplete after that date
    When the project lead reviews the milestone
    Then the milestone is shown as late with its owner
    And the current forecast is shown

  @actor_manager @process_projects @operation_complete @evidence_standard @coverage_partial
  Scenario: Close a project after accepted deliverables with recorded handoffs
    Given all required deliverables have recorded acceptance
    And open work has a named disposition
    When the project lead requests project closeout
    Then the closeout record summarizes outcome, final cost, unresolved risks
    And the closeout record summarizes operational handoffs
    And the project is not represented as complete while required acceptance remains outstanding
    # https://www.iso.org/standard/74947.html
