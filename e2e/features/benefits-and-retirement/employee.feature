@lifecycle_active_work @worker_employee
Feature: Review or change benefit or retirement elections
  These are generic workflow candidates, not promises about an employer plan or software.

  Rule: Plan documents, together with applicable law, define eligibility, choices, dates, plus evidence rules.

    @actor_worker @process_benefits @operation_review @evidence_government_guidance @coverage_partial
    Scenario: Review choices during an enrollment period
      # Source: https://www.dol.gov/agencies/ebsa/employers-and-advisers/small-business-owners/understanding-your-responsibilities
      Given an employee receives enrollment information about a specific plan for a defined period
      When the employee reviews the available choices
      Then the employee can distinguish the plan options, eligibility terms, plus the election deadline
      And the information does not imply coverage beyond the plan documents

    @important @actor_worker @process_benefits @operation_complete @condition_effective_date @evidence_domain_reference @coverage_suggested
    Scenario: Submit a timely valid election
      # Source: https://www.dol.gov/agencies/ebsa/employers-and-advisers/small-business-owners/understanding-your-responsibilities
      Given an eligible employee has the required information for an open enrollment event
      When the employee submits a complete election before the stated deadline
      Then the employee receives a record showing the election with its effective date
      And any confirmation or final approval requirement follows the plan's stated process

    @actor_worker @process_benefits @operation_update @outcome_blocked @evidence_domain_reference @coverage_suggested
    Scenario: Submit an election after the deadline
      # Source: https://www.dol.gov/agencies/ebsa/employers-and-advisers/small-business-owners/understanding-your-responsibilities
      Given the plan's stated election deadline has passed
      When the employee attempts to submit or change an election
      Then the employee is told whether the election is unavailable or requires an authorized exception review

    @actor_worker @process_benefits @operation_create @outcome_pending @evidence_domain_reference @coverage_suggested
    Scenario: Report a qualifying life event
      # Source: https://www.dol.gov/agencies/ebsa/workers-and-families/marriage-domestic-partnership
      Given an employee experiences a life event that may permit a plan election change
      When the employee reports the event with its date
      Then the employee receives the reporting deadline with applicable evidence requirements
      And the plan plus applicable law determine whether the event permits a change

    @actor_worker @process_documents @operation_receive @condition_required @evidence_domain_reference @coverage_suggested
    Scenario: Provide dependent eligibility evidence
      # Source: https://www.dol.gov/agencies/ebsa/key-topics/health-and-other-employee-benefits/dependent-coverage
      Given an employee elects dependent coverage after the plan requests evidence
      When the employee submits the requested evidence through an authorized channel
      Then the employee can see whether review is pending, accepted, or needs more information
      And the plan does not represent coverage as active before confirming its effective status

    @actor_worker @process_benefits @operation_update @outcome_rejected @evidence_domain_reference @coverage_suggested
    Scenario: Correct an incomplete or invalid election
      # Source: https://www.dol.gov/agencies/ebsa/employers-and-advisers/small-business-owners/understanding-your-responsibilities
      Given an election is incomplete or conflicts with a stated plan rule
      When the employee receives a request to correct it
      Then the employee is told what information is missing, including any applicable deadline
      And the employee can distinguish the original submission from the correction status

    @actor_worker @process_retirement @operation_update @jurisdiction_us @evidence_government_guidance @coverage_partial
    Scenario: Change a U.S. retirement salary deferral
      # Source: https://www.irs.gov/retirement-plans/plan-participant-employee/retirement-topics-contributions
      Given a U.S. employee participates in a retirement plan that permits a deferral change
      When the employee submits a permitted contribution change
      Then the employee receives the recorded rate or amount with its effective payroll date
      And Contribution types, limits, plus tax treatment follow current law under the plan's terms

    @actor_worker @process_benefits @operation_review @condition_permission_limited @evidence_domain_reference @coverage_suggested
    Scenario: Access only personal benefit information
      # Source: https://www.dol.gov/agencies/ebsa/key-topics/health-and-other-employee-benefits
      Given an employee is signed in to a benefits process
      When the employee views benefit information
      Then the employee can access only information authorized for that employee
      And dependent evidence is not exposed to unrelated workers
