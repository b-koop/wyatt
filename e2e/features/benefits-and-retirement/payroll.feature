@lifecycle_active_work @actor_payroll
Feature: Coordinate benefit deductions or retirement contributions with payroll
  These workflows describe candidate handoffs, not a specific payroll service or tax result.

  Rule: Payroll applies authorized, timely instructions under the plan alongside the payroll calendar, plus applicable law.

    @important @worker_employee @process_benefits @process_payroll @operation_reconcile @evidence_domain_reference @coverage_suggested
    Scenario: Apply an approved benefit deduction instruction
      # Sources: https://www.dol.gov/agencies/ebsa/about-ebsa/our-activities/resource-center/publications/understanding-your-fiduciary-responsibilities-under-a-group-health-plan ; https://www.irs.gov/businesses/small-businesses-self-employed/outsourcing-payroll-duties
      Given payroll receives an authorized benefit deduction instruction with an effective date
      When payroll applies the approved instruction to the applicable pay period
      Then the payroll record shows the deduction amount for the pay period, or identifies a hold or exception if it cannot be applied
      And payroll can reconcile the election, instruction, result, plus any exception

    @worker_employee @process_retirement @process_payroll @operation_deduct @jurisdiction_us @evidence_government_guidance @coverage_partial
    Scenario: Deposit U.S. retirement salary deferrals
      # Sources: https://www.irs.gov/retirement-plans/plan-participant-employee/retirement-topics-contributions ; https://www.dol.gov/node/63375
      Given a U.S. retirement plan receives employee salary deferrals through payroll
      When payroll withholds an authorized deferral from compensation
      Then the employer deposits the participant contribution as soon as it can reasonably be segregated under applicable rules
      And the contribution record can be matched to the participant, including the payroll period

    @worker_employee @process_retirement @process_payroll @operation_reconcile @outcome_pending @jurisdiction_us @evidence_government_guidance @coverage_partial
    Scenario: Resolve a missing or mismatched retirement contribution
      # Sources: https://www.irs.gov/retirement-plans/plan-participant-employee/retirement-topics-contributions ; https://www.dol.gov/node/63375
      Given a payroll deduction does not match the plan contribution record
      When payroll identifies the discrepancy during reconciliation
      Then the discrepancy is assigned for investigation, followed by correction
      And the employee is not told that a correction or tax treatment is complete until confirmed

    @worker_employee @process_benefits @process_payroll @operation_update @outcome_blocked @evidence_domain_reference @coverage_suggested
    Scenario: Hold an instruction with an invalid effective date
      # Source: https://www.dol.gov/agencies/ebsa/about-ebsa/our-activities/resource-center/publications/understanding-your-fiduciary-responsibilities-under-a-group-health-plan
      Given a deduction instruction is missing authorization or conflicts with its effective date
      When payroll reviews the instruction for processing
      Then payroll holds the instruction, then asks the authorized owner to resolve the conflict
      And payroll does not substitute an assumed deduction or contribution amount
