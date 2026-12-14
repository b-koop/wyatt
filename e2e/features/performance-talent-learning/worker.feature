@lifecycle_active_work @worker_employee @platform_workforce
Feature: Worker performance; development
  Generic workflows are candidates, not claims about any software product. [CIPD performance management](https://www.cipd.org/uk/knowledge/guides/manager-guide-effective-performance-management/); [capability map](../hr-erp/classification-map.md)

  # Candidate workflow informed by CIPD's ongoing objectives guidance; not evidence of software behavior. https://www.cipd.org/uk/knowledge/guides/manager-guide-effective-performance-management/
  @important
  @actor_worker @process_performance @operation_update @evidence_domain_reference @coverage_suggested @id-talent-002 @accepted
  Scenario: Agree an objective
    Given a worker; their manager is discussing current role expectations
    When they agree an objective with a measure; a review date follows
    Then the worker can see the objective, including its success measure

  # Candidate workflow informed by CIPD performance feedback evidence; not evidence of software behavior. https://www.cipd.org/en/knowledge/evidence-reviews/performance-feedback/
  @actor_worker @process_performance @operation_review @evidence_domain_reference @coverage_suggested @id-talent-003 @accepted
  Scenario: Add a response to a review
    Given a manager has shared a performance review with the worker
    When the worker submits comments that dispute a factual statement
    Then the review shows the worker's response alongside the disputed statement

  # Candidate workflow; no cited source establishes accessible-learning assignment behavior. See the learning accessibility research gap in the legal notes.
  @actor_worker @process_training @operation_complete @evidence_domain_reference @coverage_suggested @id-talent-004 @accepted
  Scenario: Report inaccessible assigned learning
    Given required learning is assigned in a format the worker cannot access
    When the worker reports the access barrier
    Then the assignment remains visibly unresolved. The worker can see that support is needed

  @draft @gap-identified
  Scenario: Route an access barrier and show the worker who can help
    Given an organization has configured a learning support owner
    And a worker cannot access the format of required assigned learning
    When the worker reports the access barrier without providing a diagnosis
    Then the configured owner can see the affected assignment and the operational barrier
    And the worker sees that the assignment is blocked and how to contact the owner
    And the assignment remains incomplete
    And people without access to the support case cannot see the report details
    And the support record contains only details needed to address the learning access barrier

  @draft @gap-identified
  Scenario: Offering an alternative leaves the assignment blocked until the worker can access it
    Given a required assignment is blocked by a reported access barrier
    When the authorized support owner provides an alternative through the assignment
    Then the worker can see how to access the alternative
    And the required assignment remains incomplete and blocked pending confirmation of access

  @draft @gap-identified
  Scenario: Resume the same assignment after the worker confirms access
    Given an authorized support owner provided an alternative on a blocked assignment
    And the worker has progress recorded on that assignment
    When the worker confirms they can access the alternative
    Then the same assignment is available for the remaining required work
    And prior progress and history remain visible
    And the assignment stays incomplete until the remaining work is completed and recorded

  @draft @gap-identified
  Scenario: Keep the same support owner when an alternative is also inaccessible
    Given an authorized support owner provided an alternative on a blocked assignment
    When the worker reports that they cannot access the alternative
    Then the assignment remains visibly blocked and incomplete
    And the worker can still see how to contact the same support owner
    And that owner can see the unresolved barrier and provide another alternative

  # Candidate workflow informed by CIPD development guidance; not evidence of software behavior. https://www.cipd.org/uk/knowledge/guides/manager-guide-effective-performance-management/
  @actor_worker @process_training @operation_complete @evidence_domain_reference @coverage_suggested @id-talent-001 @accepted
  Scenario: Record learning completion
    Given a worker has completed assigned learning
    When the completion is recorded
    Then the worker can see the learning status, including the recorded completion date
