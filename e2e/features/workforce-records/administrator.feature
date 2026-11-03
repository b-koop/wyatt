@important @lifecycle_change @platform_workforce
Feature: Maintain organization records for the workforce

  # APQC PCF classifies human-capital processes; this scenario is a generic workflow proposal, not evidence of software behavior.
  # https://www.apqc.org/resource-library/resource-listing/apqc-process-classification-framework-pcf-cross-industry-pdf-13
  @id-workforce-001 @accepted @actor_people_ops @process_workforce_record @operation_create @evidence_domain_reference @coverage_suggested
  Scenario: Establish an organization structure with a position
    Given an authorized administrator has confirmed the organization's details, including its position
    When the administrator records the organization unit together with the position
    Then the organization unit is available for workforce assignment.
    And the position is available for workforce assignment.
    And the administrator names an owner for each record's future updates.

  # ILO ISCO-08 classifies occupations by tasks plus duties; job title alone does not establish employment status.
  # https://isco.ilo.org/en/isco-08/
  # https://www.ilo.org/publications/international-classification-status-employment-icse-18-manual
  @id-workforce-002 @accepted @actor_people_ops @process_workforce_record @operation_create @evidence_domain_reference @coverage_partial
  Scenario: Create an employee profile from approved engagement details
    Given an employee engagement has approved identity details plus work details
    When an authorized administrator creates the workforce profile
    Then the profile records the person's role, organization, manager, plus known work location; engagement category remains distinct from occupation or job title.
  # ILO ICSE-18 explains status classification; applicable legal tests vary by jurisdiction, as do their outcomes based on facts.
  # https://www.ilo.org/publications/international-classification-status-employment-icse-18-manual
  @id-workforce-003 @accepted @actor_people_ops @process_workforce_record @operation_create @worker_contractor @condition_country_specific @evidence_domain_reference @coverage_partial
  Scenario: Record a contractor without deciding legal status from title alone
    Given an approved contractor engagement identifies the responsible organization along with work details
    When an authorized administrator records the contractor profile
    Then the profile identifies the contractor engagement separately from occupation; unresolved legal classification goes to qualified review.

  # Duplicate handling is a generic candidate workflow, not a universal matching or merge rule; GDPR supports accuracy plus security in scope, not this workflow.
  # https://www.apqc.org/resource-library/resource-listing/apqc-process-classification-framework-pcf-cross-industry-pdf-13
  # https://eur-lex.europa.eu/eli/reg/2016/679/oj
  @id-workforce-010 @accepted @actor_people_ops @process_workforce_record @operation_create @evidence_unknown @coverage_suggested
  Scenario: Flag a possible duplicate profile
    Given a proposed workforce profile matches key details in an existing profile
    When an administrator attempts to create the profile
    Then the administrator sees a possible match before finalizing a second profile.
    And neither profile is merged without an authorized decision.

  # No source establishes precedence for conflicting manager, position, or location data; GDPR supports accuracy plus rectification in scope, not this proposed review workflow.
  # https://www.apqc.org/resource-library/resource-listing/apqc-process-classification-framework-pcf-cross-industry-pdf-13
  # https://eur-lex.europa.eu/eli/reg/2016/679/oj
  @id-workforce-008 @accepted @actor_people_ops @process_workforce_record @operation_update @evidence_unknown @coverage_suggested
  Scenario: Resolve conflicting workforce details
    Given a worker's submitted details conflict with an approved organization record
    When an administrator reviews the proposed change
    Then the conflicting values, with their recorded sources, are available for comparison; the current record remains unchanged until an authorized decision.

  # Effective dating is a generic proposal; dates can affect payroll, access, plus statutory records under local rules.
  @id-workforce-009 @accepted @actor_people_ops @process_workforce_record @operation_update @condition_effective_date @evidence_unknown @coverage_suggested
  Scenario: Record a change with a future effective date
    Given an approved change to a worker's manager, position, or location has a future effective date
    When an administrator records the change
    Then the current assignment remains visible until that effective date; authorized reviewers can see the approved future change.

  # GDPR Articles 5, 16, 32 address accuracy, rectification, plus security in scope; no universal correction-log format is prescribed here.
  # https://eur-lex.europa.eu/eli/reg/2016/679/oj
  @id-workforce-006 @accepted @actor_people_ops @process_workforce_record @operation_amend @jurisdiction_unknown @evidence_regulation @coverage_partial
  Scenario: Correct an inaccurate worker record while preserving review evidence
    Given an authorized administrator has verified a correction request
    When the administrator corrects the worker record
    Then the current profile shows corrected information; authorized reviewers can identify the correction decision, including its date.

  # GDPR Articles 5, 32 support appropriate safeguards alongside data minimization; access roles vary, while safeguards depend on context.
  # https://eur-lex.europa.eu/eli/reg/2016/679/oj
  @id-workforce-004 @accepted @actor_people_ops @process_access @operation_review @condition_permission_limited @evidence_regulation @coverage_partial
  Scenario: Deny access beyond an administrator's assigned responsibility
    Given an administrator does not have permission to view a restricted worker record
    When the administrator requests that record
    Then the restricted information is not disclosed; the administrator can see that access was denied.

  # GDPR Article 5(1)(e) requires storage limitation in its scope, subject to exceptions; it does not set one universal employment-record period.
  # https://eur-lex.europa.eu/eli/reg/2016/679/oj
  @id-workforce-007 @accepted @actor_people_ops @process_workforce_record @operation_review @jurisdiction_unknown @condition_country_specific @evidence_regulation @coverage_partial
  Scenario: Review a record approaching its retention limit
    Given a workforce record has reached a locally defined retention review date
    When an authorized records owner reviews the record
    Then the owner can see the applicable retention basis, including the review outcome; this generic workflow does not by itself warrant deleting the record.
  # Reporting-line or location changes can affect other processes; APQC supports the process-family context, not this specific software behavior.
  # https://www.apqc.org/resource-library/resource-listing/apqc-process-classification-framework-pcf-cross-industry-pdf-13
  @id-workforce-005 @accepted @actor_people_ops @process_workforce_record @operation_update @evidence_domain_reference @coverage_suggested
  Scenario: Update a worker's reporting line with a work location
    Given an approved change names a new manager together with a work location for a worker
    When an authorized administrator records the change
    Then the approved change sets the worker's current manager, along with the work location; authorized reviewers can still access the prior assignment.

  # ILO ICSE-18 supports employment-status classification; it does not define a universal status lifecycle or effective-date behavior for worker relationships.
  # https://www.ilo.org/publications/international-classification-status-employment-icse-18-manual
  @id-workforce-016 @accepted
  @actor_people_ops @process_workforce_record @operation_update @condition_effective_date @evidence_unknown @coverage_suggested
  Scenario: Record an approved worker status change
    Given an approved change moves a worker relationship from active to ended on a stated date
    When an authorized administrator records the status change
    Then the record shows the stated status alongside its effective date; authorized reviewers can still access the prior status.

  # Late-change handling is a generic workflow proposal; GDPR Articles 5, 16 support accuracy alongside rectification in scope, not effective-date processing.
  # Responsible downstream processes depend on jurisdiction, as well as organization policy.
  # https://www.apqc.org/resource-library/resource-listing/apqc-process-classification-framework-pcf-cross-industry-pdf-13
  # https://eur-lex.europa.eu/eli/reg/2016/679/oj
  @actor_people_ops @process_workforce_record @operation_update @condition_effective_date @evidence_unknown @coverage_suggested
  Scenario: Correct a change entered after its effective date
    Given an approved worker change was entered after its effective date
    When an authorized administrator records the late change
    Then the record shows the decision date alongside the effective date; it identifies any affected downstream work for review.

  # Explicit administrator mapping preserves the existing account/profile identity boundary; no email matching is used.
  @id-workforce-011 @accepted @actor_people_ops @process_access @operation_assign @condition_permission_limited @coverage_partial
  Scenario: Link a Wyatt account to an employee profile
    Given an authorized administrator has created an employee profile
    And the target Wyatt account is not linked to a profile in this organization
    When the administrator explicitly links that account to the employee profile
    Then the administrator can confirm the account is linked to the employee profile
    And the link records which administrator created it and when
