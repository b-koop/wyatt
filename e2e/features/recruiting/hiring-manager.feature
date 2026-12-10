@lifecycle_recruitment @platform_generic @process_recruitment
Feature: Hiring manager participation

  # Generic workflow proposal, not a product capability claim: https://www.cipd.org/en/knowledge/factsheets/recruitment-factsheet/
  @actor_manager @operation_create @evidence_domain_reference @coverage_suggested
  Scenario: Request recruitment for a defined workforce need
    Given a team has a documented skills or capacity gap
    When a hiring manager requests a role with a documented business need, duties, location
    Then the hiring manager can see that the requisition is awaiting review

  # Separate outcome coverage is a proposal only. Decision authority, decline
  # reasons, and revision or resubmission rules still need the business owner's input.
  @id-recruiting-011 @draft @needs-human-validation @actor_manager @operation_review @evidence_domain_reference @coverage_partial
  Scenario Outline: Find a requisition after an authorized review decision
    Given requisition "REQ-001" for role "Inventory coordinator" has an authorized decision of "<decision>"
    When the hiring manager returns to requisition "REQ-001"
    Then the hiring manager sees requisition "REQ-001" with status "<decision>"

    Examples:
      | decision |
      | approved |
      | declined |

  # Generic workflow proposal; selection should use relevant evidence: https://www.cipd.org/en/knowledge/factsheets/selection-factsheet/
  @actor_manager @operation_review @evidence_domain_reference @coverage_suggested
  Scenario: Review candidates against agreed criteria
    Given a recruiter has shared applications for a vacancy with approved selection criteria
    When a hiring manager submits a shortlist recommendation
    Then the recruiter can see the recommendation with its job-related evidence

  # US federal law prohibits hiring discrimination: https://www.eeoc.gov/prohibited-employment-policiespractices
  @actor_manager @operation_review @evidence_regulation @coverage_partial @jurisdiction_us
  Scenario: Record an evidence-based final recommendation
    Given interviewers have assessed candidates using the announced criteria
    When a hiring manager recommends a candidate
    Then the recommendation cites role-related evidence; required approval remains outstanding

  # Generic workflow proposal; UK data minimization, retention guidance: https://ico.org.uk/for-organisations/uk-gdpr-guidance-and-resources/employment/recruitment-and-selection/
  @actor_manager @operation_receive @evidence_government_guidance @coverage_partial @jurisdiction_gb
  Scenario: Receive only recruitment information needed for the hiring handoff
    Given a selected candidate is moving to the hiring process
    When a hiring manager receives the approved handoff
    Then the handoff contains only information needed to prepare for hiring; unrelated candidate records are omitted
