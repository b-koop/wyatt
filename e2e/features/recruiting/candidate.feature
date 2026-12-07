@important @lifecycle_recruitment @worker_unknown @platform_generic @process_recruitment
Feature: Candidate application selection

  # Generic workflow proposals, not evidence of software behavior: https://www.cipd.org/en/knowledge/factsheets/selection-factsheet/
  @actor_candidate @operation_create @evidence_domain_reference @coverage_suggested
  Scenario: Submit a complete application
    Given a candidate has reviewed the vacancy, including its application privacy information
    When the candidate submits an application with the requested role-related information
    Then the candidate receives confirmation of the application, followed by the next stated step

  # Generic workflow proposals; privacy duties depend on jurisdiction. UK guidance: https://ico.org.uk/for-organisations/uk-gdpr-guidance-and-resources/employment/recruitment-and-selection/
  @actor_candidate @operation_update @evidence_government_guidance @coverage_partial @jurisdiction_gb
  Scenario: Correct an application before its stated deadline
    Given a candidate has submitted an application; the vacancy permits changes before its deadline
    When the candidate updates an application field
    Then the candidate can see the updated information; the recruiter can review the current version

  # US federal law: https://www.eeoc.gov/laws/guidance/enforcement-guidance-reasonable-accommodation-and-undue-hardship-under-ada
  @actor_candidate @operation_notify @evidence_regulation @coverage_partial @jurisdiction_us
  Scenario: Request an accommodation for a selection step
    Given a candidate is invited to an interview or assessment
    When the candidate asks for an adjustment to participate
    When the assigned coordinator responds with an arrangement
    Then the candidate receives a private response about arranging the request without disclosing it to other candidates

  # US federal law: https://www.eeoc.gov/pre-employment-inquiries-and-medical-questions-examinations
  @actor_candidate @operation_review @evidence_regulation @coverage_partial @jurisdiction_us
  Scenario: Answer a job-function question without a pre-offer medical inquiry
    Given a candidate is completing a selection stage before a conditional offer
    When the employer asks whether the candidate can perform a specific job function
    Then the question does not require the candidate to disclose a disability or medical history

  # US federal FCRA process applies when a consumer reporting agency supplies a report: https://consumer.ftc.gov/articles/employer-background-checks-and-your-rights
  @actor_candidate @operation_review @evidence_regulation @coverage_partial @jurisdiction_us
  Scenario: Review a report before an adverse hiring decision
    Given a candidate receives notice that an employment decision may rely on a consumer report
    When the candidate reviews the report, including its rights summary
    Then the candidate has an opportunity to dispute inaccurate or incomplete information before the final decision

  # Generic workflow proposal; UK retention/privacy guidance: https://ico.org.uk/for-organisations/uk-gdpr-guidance-and-resources/employment/recruitment-and-selection/
  @actor_candidate @operation_withdraw @evidence_government_guidance @coverage_partial @jurisdiction_gb
  Scenario: Withdraw from consideration
    Given a candidate has an active application
    When the candidate withdraws from the vacancy
    Then the candidate receives confirmation; the application is no longer presented as active

  # Generic workflow proposal; privacy duties depend on jurisdiction: https://ico.org.uk/for-organisations/uk-gdpr-guidance-and-resources/employment/recruitment-and-selection/
  @actor_candidate @operation_reject @evidence_government_guidance @coverage_suggested @jurisdiction_unknown
  Scenario: Receive an unsuccessful outcome
    Given a recruiter has recorded a final decision not to progress the application
    When the candidate is notified of the outcome
    Then the candidate receives the decision, together with any stated route for questions or feedback

  # Generic workflow proposal; vacancy status, candidate communication need product evidence: https://www.cipd.org/en/knowledge/tools/recruitment-process/
  @actor_candidate @operation_reject @evidence_domain_reference @coverage_suggested
  Scenario: Attempt to apply after a vacancy closes
    Given a candidate opens a vacancy after its stated closing time
    When the candidate tries to submit an application
    Then the candidate is told that applications are closed; no submission confirmation is shown
