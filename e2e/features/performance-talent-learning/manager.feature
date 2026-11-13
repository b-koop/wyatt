@lifecycle_active_work @worker_employee @platform_workforce
Feature: Manager performance; talent planning
  Generic workflows are candidates, not claims about any software product. [CIPD performance management](https://www.cipd.org/uk/knowledge/guides/manager-guide-effective-performance-management/); [CIPD feedback evidence](https://www.cipd.org/en/knowledge/evidence-reviews/performance-feedback/)

  # Candidate workflow informed by CIPD performance management guidance; not evidence of software behavior. https://www.cipd.org/uk/knowledge/guides/manager-guide-effective-performance-management/
  @important
  @id-talent-006 @accepted @actor_manager @process_performance @operation_review @evidence_domain_reference @coverage_suggested
  Scenario: Review performance with worker context
    Given a worker has agreed objectives; feedback is dated, and the worker responds to a disputed statement
    When the manager completes a performance review
    Then the completed review shows the worker's disputed statement and response, alongside manager evidence, outcome, and agreed next steps

  # Selected working default: preserve prior authorship and dates; the new manager's work is separately attributable.
  @actor_manager @process_performance @operation_update @evidence_domain_reference @coverage_suggested
  Scenario: Adjust expectations after a manager change
    Given a worker's reporting manager changes before the review is complete
    When the new manager reviews the worker's objectives and prior feedback
    Then the review remains available with each contribution attributed to its author and date
    And new expectations do not overwrite prior feedback

  # Selected working default: a missed date is recorded separately from performance conclusions.
  @actor_manager @process_performance @operation_review @evidence_domain_reference @coverage_suggested
  Scenario: Address a missed objective deadline
    Given a worker has not met an objective deadline
    When the manager records the outcome and any documented context or changed priorities
    Then the record distinguishes the missed deadline from that context
    And the missed deadline does not automatically determine a performance rating

  # Candidate workflow informed by CIPD development guidance; not evidence of software behavior. https://www.cipd.org/uk/knowledge/guides/manager-guide-effective-performance-management/
  @id-talent-007 @accepted @actor_manager @process_training @operation_assign @evidence_domain_reference @coverage_suggested
  Scenario: Assign development learning
    Given a worker, together with their manager, has identified a skill to develop
    When the manager assigns relevant learning with a due date
    Then the worker can see the learning purpose; the completion expectation is clear

