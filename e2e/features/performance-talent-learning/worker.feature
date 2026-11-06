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

  # Candidate workflow informed by CIPD development guidance; not evidence of software behavior. https://www.cipd.org/uk/knowledge/guides/manager-guide-effective-performance-management/
  @actor_worker @process_training @operation_complete @evidence_domain_reference @coverage_suggested @id-talent-001 @accepted
  Scenario: Record learning completion
    Given a worker has completed assigned learning
    When the completion is recorded
    Then the worker can see the learning status, including the recorded completion date
