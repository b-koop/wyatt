@lifecycle_active_work @worker_employee @platform_workforce
Feature: Manager performance; talent planning
  Generic workflows are candidates, not claims about any software product. [CIPD performance management](https://www.cipd.org/uk/knowledge/guides/manager-guide-effective-performance-management/); [CIPD feedback evidence](https://www.cipd.org/en/knowledge/evidence-reviews/performance-feedback/)

  # Candidate workflow informed by CIPD performance management guidance; not evidence of software behavior. https://www.cipd.org/uk/knowledge/guides/manager-guide-effective-performance-management/
  @important
  @id-talent-006 @accepted @actor_manager @process_performance @operation_review @evidence_domain_reference @coverage_suggested
  Scenario: Review performance with worker context
    Given a worker has agreed objectives; feedback is dated
    When the manager completes a performance review
    Then the review identifies evidence, outcomes, worker comments; agreed next steps are listed

  # Candidate workflow; manager-change ownership, attribution remain an open process question. See backend-legal.md.
  @actor_manager @process_performance @operation_update @evidence_domain_reference @coverage_suggested
  Scenario: Adjust expectations after a manager change
    Given a worker's reporting manager changes before the review is complete
    When the new manager reviews the worker's objectives, along with prior feedback
    Then the worker's review remains available. The review shows its authors, with dates

  # Candidate workflow informed by CIPD performance management guidance; not evidence of software behavior. https://www.cipd.org/uk/knowledge/guides/manager-guide-effective-performance-management/
  @actor_manager @process_performance @operation_review @evidence_domain_reference @coverage_suggested
  Scenario: Address a missed objective deadline
    Given a worker has not met an objective deadline
    When the manager records the outcome
    Then the record distinguishes the missed deadline from any documented context or changed priorities

  # Candidate workflow informed by CIPD development guidance; not evidence of software behavior. https://www.cipd.org/uk/knowledge/guides/manager-guide-effective-performance-management/
  @id-talent-007 @accepted @actor_manager @process_training @operation_assign @evidence_domain_reference @coverage_suggested
  Scenario: Assign development learning
    Given a worker, together with their manager, has identified a skill to develop
    When the manager assigns relevant learning with a due date
    Then the worker can see the learning purpose; the completion expectation is clear

  # Candidate workflow; no cited source establishes this disputed-review record behavior.
  @actor_manager @process_performance @operation_update @evidence_domain_reference @coverage_suggested
  Scenario: Document a disputed review
    Given a worker disputes evidence in a draft review
    When the manager records the review decision
    Then the worker's disagreement, along with the manager's response, remains visible in the review
