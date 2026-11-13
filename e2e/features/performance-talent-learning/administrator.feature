@lifecycle_active_work @worker_employee @platform_workforce
Feature: Administrator talent records
  Generic workflows are candidates, not claims about any software product. [ICO employment records](https://ico.org.uk/media/for-organisations/uk-gdpr-guidance-and-resources/employment/keeping-employment-records-0-0.pdf); [EEOC recordkeeping](https://www.eeoc.gov/employers/summary-selected-recordkeeping-obligations-29-cfr-part-1602)

  # Candidate workflow informed by ICO employment-record guidance on accuracy, including corrections; not evidence of software behavior. https://ico.org.uk/media/for-organisations/uk-gdpr-guidance-and-resources/employment/keeping-employment-records-0-0.pdf
  @actor_people_ops @process_performance @operation_update @evidence_domain_reference @coverage_suggested @id-talent-005 @accepted
  Scenario: Correct a disputed factual record
    Given a worker has challenged a factual item in a performance record
    When an authorized administrator records a correction
    Then the current record reflects the correction. It preserves an understandable record of the change

  # Selected working defaults: local assignment tracking is not LMS integration. An inaccessible assignment is not completion.
  @actor_people_ops @process_training @operation_assign @evidence_domain_reference @coverage_suggested
  Scenario: Track required learning
    Given required learning has been assigned to a worker group with a due date
    When an administrator reviews assignment status
    Then the administrator can distinguish completed assignments, pending assignments, and assignments with blocked access
    And an assignment with blocked access is not reported as completed

  # Selected working default: worker-provided evidence remains unverified until an authorized reviewer records a basis.
  @actor_people_ops @process_compliance @operation_update @evidence_domain_reference @coverage_suggested
  Scenario: Maintain qualification evidence
    Given a worker has supplied evidence of a job-related qualification
    When an authorized administrator records the evidence and its reported validity dates
    Then the record identifies the evidence source and dates
    And the qualification remains unverified until an authorized reviewer records the verification basis

  # Selected working default: keep readiness tentative, distinguish it from appointment, and restrict access.
  @actor_people_ops @process_workforce_planning @operation_review @evidence_domain_reference @coverage_suggested
  Scenario: Review succession coverage
    Given an organization has identified critical roles for continuity planning
    When an authorized administrator reviews succession records
    Then the administrator can distinguish recorded readiness assessments from confirmed appointments
    And succession records are visible only to authorized reviewers
