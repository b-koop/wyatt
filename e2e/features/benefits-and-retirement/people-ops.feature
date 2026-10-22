@lifecycle_active_work @actor_people_ops
Feature: Administer benefit eligibility; manage enrollment
  Workflow examples are proposals unless a cited legal or plan source states a rule.

  Rule: Authorized administrators honor governing plan terms within their authority.

    @important @worker_employee @process_benefits @operation_review @condition_effective_date @evidence_government_guidance @coverage_partial
    Scenario: Review eligibility for a benefit event
      # Source: https://www.dol.gov/agencies/ebsa/employers-and-advisers/small-business-owners/understanding-your-responsibilities
      Given a worker record changes in a way that may affect plan eligibility
      When an authorized administrator reviews the event against the governing plan
      Then authorized users can see the eligibility result plus its effective date
      And the event does not establish coverage or override plan terms

    @worker_employee @process_benefits @operation_notify @evidence_domain_reference @coverage_suggested
    Scenario: Notify an employee of a benefit election deadline
      # Source: https://www.dol.gov/agencies/ebsa/employers-and-advisers/small-business-owners/understanding-your-responsibilities
      Given an employee has an enrollment event with a defined deadline
      When an authorized administrator issues enrollment information
      Then the notice states the choices, deadline, required evidence, plus contact path
      And it distinguishes plan rules from employer workflow instructions

    @worker_employee @process_benefits @operation_review @outcome_pending @evidence_domain_reference @coverage_suggested
    Scenario: Review dependent evidence
      # Source: https://www.dol.gov/agencies/ebsa/key-topics/health-and-other-employee-benefits/dependent-coverage
      Given a dependent coverage election requires plan eligibility evidence
      When an authorized reviewer assesses the submitted evidence
      Then the reviewer records a decision or a specific request for more information
      And only authorized reviewers can access the evidence

    @worker_employee @process_benefits @operation_reconcile @evidence_domain_reference @coverage_suggested
    Scenario: Correct a disputed election record
      # Source: https://www.dol.gov/agencies/ebsa/employers-and-advisers/small-business-owners/understanding-your-responsibilities
      Given an employee disputes a recorded election or effective date
      When an authorized administrator reviews the submission against the plan terms
      Then the administrator records the correction, or explains the decision with its next review path
      And authorized reviewers can access the prior record, including correction history

    @worker_employee @process_benefits @process_payroll @operation_reconcile @evidence_government_guidance @coverage_partial
    Scenario: Reconcile benefit deduction instructions with payroll
      # Sources: https://www.dol.gov/node/63375 ; https://www.irs.gov/businesses/small-businesses-self-employed/outsourcing-payroll-duties
      Given an approved benefit election changes a payroll deduction or contribution instruction
      When an authorized administrator reconciles the instruction with the applicable payroll period
      Then mismatched, missing, or late items are identified for correction before or after processing, as applicable
      And outsourcing alone does not shift applicable deposit duties or employer tax responsibilities

    @worker_employee @process_benefits @operation_update @outcome_blocked @evidence_domain_reference @coverage_suggested
    Scenario: Reject an unauthorized change to plan terms
      # Source: https://www.dol.gov/agencies/ebsa/about-ebsa/our-activities/resource-center/publications/understanding-your-fiduciary-responsibilities-under-a-group-health-plan
      Given an administrator lacks authority to amend the governing plan
      When the administrator attempts to change eligibility or coverage terms
      Then the change is blocked or referred to the authorized plan decision-maker
      And the recorded plan terms remain unchanged

    @worker_employee @process_benefits @operation_terminate @condition_effective_date @jurisdiction_us @evidence_government_guidance @coverage_partial
    Scenario: Review U.S. health plan coverage after employment ends
      # Source: https://www.dol.gov/agencies/ebsa/about-ebsa/our-activities/resource-center/publications/an-employers-guide-to-group-health-continuation-coverage-under-cobra
      Given a U.S. employee's work relationship ends, potentially affecting employer health coverage
      When an authorized administrator reviews the event under applicable plan rules for continuation coverage
      Then the responsible party is assigned required notices, followed by next steps
      And applicable law plus the facts determine COBRA eligibility, deadlines, plus coverage

    @worker_employee @process_benefits @operation_review @condition_permission_limited @evidence_domain_reference @coverage_suggested
    Scenario: Restrict access to sensitive benefit evidence
      # Source: https://www.hhs.gov/hipaa/for-professionals/privacy/guidance/health-plans/index.html
      Given an administrator has a defined role in benefit administration
      When the administrator accesses a benefit record
      Then access is limited to information needed for that authorized role
      And the employer does not treat every benefit record as automatically subject to HIPAA
