@lifecycle_onboarding @actor_people_ops
Feature: Admin onboarding
  Describe administrator actions for setup, oversight, or recovery. Organizational policy plus platform configuration define permissions or available functions.
  # Domain context: https://www.cipd.org/en/knowledge/guides/employee-induction/

  Rule: Administrators act only within their assigned authority or access to worker information.

    @worker_employee @process_agreement @operation_create @coverage_suggested
    Scenario: Prepare onboarding for an employee
      # Process source: induction includes organization, team, plus role information, not a system workflow. [CIPD employee induction](https://www.cipd.org/en/knowledge/guides/employee-induction/)
      Given an authorized administrator has the employee's approved employment details
      When the administrator prepares the agreed onboarding steps
      Then the employee can receive instructions for the next required action
      # Research: verify who may create or change employee records, agreements, or start dates for each employment arrangement.

    @id-onboarding-004 @accepted @worker_employee @process_work_authorization @operation_verify @condition_country_specific @jurisdiction_us @evidence_government_guidance @coverage_partial
    Scenario: Track the employer's United States Form I-9 review deadline
      # United States federal rule: the employer generally completes the employer review within three business days after the first day; a shorter engagement requires completion by the first day. [USCIS Form I-9 instructions](https://www.uscis.gov/sites/default/files/document/forms/i-9instr.pdf)
      Given an employee began work in the United States on Monday, February 2, 2026, where Form I-9 applies
      And the employee is expected to work through Friday, February 6, 2026
      And the employer has not completed Section 2
      When an authorized administrator reviews the employer's verification status
      Then the administrator can identify a pending Section 2 review due by Thursday, February 5, 2026
      # Legal scope: federal Form I-9 timing only; other requirements or exceptions need separate review.

    @worker_employee @process_workforce_record @operation_update @condition_effective_date @coverage_suggested
    Scenario: Update onboarding after an approved start-date change
      # Process context: hiring or onboarding handoffs are organization-specific, not a universal automated workflow. [APQC Cross-Industry PCF](https://www.apqc.org/resource-library/resource-listing/apqc-process-classification-framework-pcf-cross-industry-pdf-13)
      Given an authorized approver has confirmed a changed employee start date
      When the administrator records the approved date
      Then the administrator can identify which instructions, tasks, or dependent arrangements need review

    @worker_employee @process_access @operation_assign @condition_permission_limited @coverage_suggested
    Scenario: Arrange approved access or equipment for a new employee
      # Candidate handoff; NIST supports security or access-control principles; APQC supplies process context. Neither establishes a universal access/equipment request workflow. [NIST SP 800-53 Rev. 5](https://csrc.nist.gov/pubs/sp/800/53/r5/upd1/final); [APQC Cross-Industry PCF](https://www.apqc.org/resource-library/resource-listing/apqc-process-classification-framework-pcf-cross-industry-pdf-13)
      Given an employee's role or start date is approved; the administrator can request access or equipment
      When the administrator submits approved access or equipment requests
      Then the administrator can identify the responsible fulfillment contact or outstanding handoff

    @worker_employee @process_training @operation_assign @coverage_suggested
    Scenario: Assign role-relevant orientation
      # Process source: induction covers organization, team, or role information; assignment plus completion tracking are candidate workflows. [CIPD employee induction](https://www.cipd.org/en/knowledge/guides/employee-induction/)
      Given the employee's role or work context is known
      When the administrator assigns the relevant orientation activities
      Then the employee can identify the activities, their owner, or any stated completion timing

    @worker_employee @process_workforce_record @operation_update @condition_permission_limited @outcome_denied @coverage_suggested
    Scenario: Refuse an unauthorized onboarding change
      # Process source: the organization must define record authority; frameworks do not specify a product permission model. [ISO 30414](https://www.iso.org/standard/30414)
      Given an administrator lacks authority to change an employee's approved engagement details
      When the administrator attempts that change
      Then the change is not presented as approved; the administrator can identify the authorized review route


    @worker_contractor @process_approval @operation_approve @coverage_unknown
    Scenario: Route an engagement agreement for required approval
      # Research basis: approval is an organizational policy choice, not a universal legal or system requirement. [APQC Cross-Industry PCF, Version 8.0](https://www.apqc.org/resource-library/resource-listing/apqc-process-classification-framework-pcf-cross-industry-pdf-13)
      Given organizational policy requires approval before an agreement is sent
      When an administrator submits the agreement for review
      Then the assigned approver can approve it or return it with a reason
      # Research: establish applicable approval thresholds, delegation, sequencing, or audit evidence.

    @process_workforce_record @operation_review @condition_permission_limited @coverage_suggested
    Scenario: Review onboarding progress
      # Process source: induction or employee experience are people-practice domains, not proof of status tracking. [CIPD people practice](https://www.cipd.org/en/the-people-profession/the-profession-map/explore-the-profession-map/core-knowledge/people-practice/)
      Given an administrator has permission to view relevant onboarding records
      When the administrator reviews a worker's onboarding progress
      Then the administrator can identify completed, outstanding, or blocked tasks
      # Research: verify available filters, status definitions, retention windows, visibility by role or jurisdiction.

    @process_documents @operation_notify @condition_permission_limited @coverage_unknown
    Scenario: Remind a worker about outstanding tasks
      # Process source: induction guidance supports clear employee information, not a platform reminder feature. [CIPD employee induction](https://www.cipd.org/en/knowledge/guides/employee-induction/)
      Given a worker has outstanding onboarding tasks; the administrator has authority to contact the worker
      When the administrator sends a reminder
      Then the administrator can confirm the reminder's recipient or delivery status
      # Research: verify reminder channels, frequency limits, manager copies, delivery-failure recovery.

    @process_workforce_record @operation_export @condition_permission_limited @coverage_unknown
    Scenario: Provide an authorized onboarding status report
      # Research basis: human-capital reporting is a recognized domain; export controls require separate evidence. [ISO 30414](https://www.iso.org/standard/30414)
      Given an administrator has permission to report onboarding information
      When the administrator prepares a status report
      Then the report contains only information the administrator is authorized to access
      # Research: verify export fields, privacy controls, audit history, applicable retention requirements.

    @process_workflow @operation_create @condition_permission_limited @coverage_partial
    Scenario: Configure a start-date onboarding reminder
      # Process source: induction includes role-relevant organization information; automation is unverified. [CIPD employee induction](https://www.cipd.org/en/knowledge/guides/employee-induction/)
      Given the organization has chosen to automate a reminder relative to a start date
      When an authorized administrator configures the reminder or its intended recipients
      Then the administrator can review the trigger, message, or worker group before enabling it
      # Research: confirm whether the platform supports this workflow, which data the author may use, or what limits or failure states apply.

    @process_workflow @operation_update @outcome_blocked @coverage_unknown
    Scenario: Narrow an onboarding trigger to relevant changes
      # Research basis: this is a generic workflow candidate, not proof of automation or trigger behavior. [APQC Cross-Industry PCF, Version 8.0](https://www.apqc.org/resource-library/resource-listing/apqc-process-classification-framework-pcf-cross-industry-pdf-13)
      Given an onboarding workflow should respond to a specific worker information change
      When an administrator configures the workflow condition
      Then unrelated worker updates do not meet that specific condition
      # Research: verify trigger semantics, bulk-update behavior, duplicate notifications, or safeguards in the selected platform.

    @process_workflow @condition_permission_limited @coverage_unknown
    Scenario: Recover when workflow ownership or access changes
      # Research basis: access, ownership, or organization controls require definition; this source does not establish a product recovery path. [APQC Cross-Industry PCF, Version 8.0](https://www.apqc.org/resource-library/resource-listing/apqc-process-classification-framework-pcf-cross-industry-pdf-13)
      Given an onboarding workflow depends on an administrator's access or role
      When that administrator loses the required access
      Then an authorized owner can identify whether the workflow remains active or how to restore oversight
      # Research: test role removal or account deactivation; document task ownership, notification, audit, recovery outcomes.
