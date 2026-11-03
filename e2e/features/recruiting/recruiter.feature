@lifecycle_recruitment @platform_generic @process_recruitment
Feature: Recruiter-led hiring workflow

  # Generic workflow proposal; workforce planning context: https://www.cipd.org/en/knowledge/factsheets/workforce-planning-factsheet/
  @id-recruiting-001 @accepted @actor_recruiter @operation_create @evidence_domain_reference @coverage_suggested
  Scenario: Open an approved requisition
    Given a hiring need has an approved role, budget, location; decision authority is in place
    When a recruiter opens the requisition for candidate sourcing
    Then the recruiter can see the approved role details; the hiring manager can see that sourcing has started

  # Generic workflow proposal; avoid unvalidated criteria: https://www.cipd.org/en/knowledge/factsheets/selection-factsheet/
  @id-recruiting-002 @accepted @actor_recruiter @operation_create @evidence_domain_reference @coverage_suggested
  Scenario: Publish a vacancy with defined criteria
    Given an open requisition has approved essential criteria; an accessible application route is available
    When a recruiter publishes the vacancy
    Then candidates can review the role requirements, application steps; an access-needs contact route is provided

  # US federal anti-discrimination requirements: https://www.eeoc.gov/prohibited-employment-policiespractices
  @id-recruiting-003 @accepted @actor_recruiter @operation_review @evidence_regulation @coverage_partial @jurisdiction_us
  Scenario: Apply the same job-related criteria to each application
    Given applicants are being assessed against criteria set for the vacancy
    When a recruiter records a shortlist decision
    Then the recorded reason refers to job-related evidence; the same criteria are available for each applicant

  # US federal ADA accommodation guidance: https://www.eeoc.gov/laws/guidance/enforcement-guidance-reasonable-accommodation-and-undue-hardship-under-ada
  @id-recruiting-004 @accepted @actor_recruiter @operation_review @evidence_regulation @coverage_partial @jurisdiction_us
  Scenario: Keep an accommodation request separate from selection scoring
    Given a candidate requests an interview or assessment adjustment; a named accommodation coordinator is assigned
    When a recruiter arranges the selection step
    Then the request is handled privately; the candidate is assessed against the role criteria

  # Generic workflow proposal; validate process accuracy; check that assessments are accessible: https://www.cipd.org/en/knowledge/factsheets/selection-factsheet/
  @id-recruiting-005 @accepted @actor_recruiter @operation_review @evidence_domain_reference @coverage_suggested
  Scenario: Record an assessment decision with evidence
    Given a candidate has completed the announced selection stages
    When a recruiter records the assessment outcome
    Then the decision record shows the criteria, evidence, outcome, along with any required reviewer

  # US federal FCRA requirements where a consumer report is used: https://consumer.ftc.gov/articles/employer-background-checks-and-your-rights
  @id-recruiting-006 @accepted @actor_recruiter @operation_notify @evidence_regulation @coverage_partial @jurisdiction_us
  Scenario: Pause a report-based rejection for pre-adverse notice
    Given a recruiter may reject a candidate based partly on a consumer report from a reporting agency
    When the recruiter starts the adverse-action process
    Then the candidate receives the report with a rights summary before a final decision

  # Generic workflow proposal; UK retention principles: https://ico.org.uk/for-organisations/uk-gdpr-guidance-and-resources/employment/recruitment-and-selection/
  @id-recruiting-007 @accepted @actor_recruiter @operation_approve @evidence_government_guidance @coverage_partial @jurisdiction_gb
  Scenario: Send an offer after selection approval
    Given the selection decision, along with the offer terms, has the required approvals
    When a recruiter sends the offer to the selected candidate
    Then the candidate can review the terms, then respond; the recruiter can see the response status

  # Generic workflow proposal; avoid recording unsupported conclusions: https://www.eeoc.gov/employers/summary-selected-recordkeeping-obligations-29-cfr-part-1602
  @id-recruiting-008 @accepted @actor_recruiter @operation_reject @evidence_regulation @coverage_partial @jurisdiction_us
  Scenario: Close unsuccessful applications with a recorded decision
    Given a candidate is not selected; the decision is final
    When a recruiter closes the application
    Then authorized hiring staff can see the decision reason alongside the notice status

  # EEOC retention scope varies by employer; duration varies by record: https://www.eeoc.gov/employers/summary-selected-recordkeeping-obligations-29-cfr-part-1602
  @id-recruiting-009 @accepted @actor_recruiter @operation_track @evidence_regulation @coverage_partial @jurisdiction_us
  Scenario: Preserve records when a relevant claim is pending
    Given a hiring record is subject to a pending discrimination charge or litigation
    When its ordinary deletion date arrives
    Then the record remains preserved until the applicable preservation duty ends

  # Generic workflow proposal; publish-control requirements need local policy evidence: https://www.cipd.org/en/knowledge/tools/recruitment-process/
  @id-recruiting-010 @accepted @actor_recruiter @operation_reject @evidence_domain_reference @coverage_suggested
  Scenario: Prevent publication without required approval
    Given a requisition does not have the approval required by the organization
    When a recruiter attempts to publish the vacancy
    Then the vacancy remains unpublished; the recruiter can see which approval is missing


