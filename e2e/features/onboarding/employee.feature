@lifecycle_onboarding @worker_employee
Feature: Employee onboarding
  Describe employee-facing onboarding paths that keep employer, jurisdiction, or platform choices explicit.
  # Domain context: https://www.cipd.org/en/knowledge/guides/employee-induction/
  
  Rule: An employee completes only the onboarding tasks required for their role or employment arrangement.

    @important
    @actor_worker @process_documents @operation_complete @evidence_domain_reference @coverage_suggested
    Scenario: Complete assigned onboarding tasks
      # Process source: induction covers role, organization, or team information; task tracking is not established. [CIPD employee induction](https://www.cipd.org/en/knowledge/guides/employee-induction/)
      Given an employee has received onboarding instructions
      When the employee completes the tasks assigned for their role
      Then the employee, responsible administrator, or other authorized users can see completed tasks marked complete; only remaining required tasks appear outstanding

    @actor_worker @process_documents @condition_country_specific @coverage_unknown
    Scenario: Provide requested identity or work-eligibility evidence
      # Research basis: identity or work-eligibility evidence is jurisdiction-specific; this source does not set evidence requirements. [CIPD employee induction](https://www.cipd.org/en/knowledge/guides/employee-induction/)
      Given the employer's process requests identity or work-eligibility evidence
      When the employee submits the requested evidence
      Then the responsible reviewer can determine whether it is complete or needs correction
      # Research: identify the applicable authority, evidence, reviewer, retention period, correction process for each jurisdiction.

    @actor_worker @process_agreement @operation_sign @coverage_suggested
    Scenario: Sign an employment agreement
      # U.S. legal source only: electronic signature effect depends on statutory scope or exceptions; this is not a universal signature rule. [15 U.S.C. § 7001](https://uscode.house.gov/us/usc/119-118/t15/s7001/)
      Given the employee has reviewed an agreement required for the employment arrangement
      When the employee signs the agreement
      Then the agreement's signature status is available to the employee or an authorized administrator
      # Research: establish whether signature sequence, countersignature, or start-date restrictions apply to each arrangement.

    @actor_worker @process_payroll @operation_create @condition_country_specific @coverage_unknown
    Scenario: Submit payment information
      # Research basis: payroll information or employer duties are distinct from a system's payment-details workflow. [IRS payroll outsourcing duties](https://www.irs.gov/businesses/small-businesses-self-employed/outsourcing-payroll-duties)
      Given the employer's payroll process requires information the employee has not submitted
      When the employee submits the required payment information
      Then the employee is told whether it was received or any applicable effective date
      # Research: verify payment methods, verification, cutoff handling, notification rules by payroll process or jurisdiction.

    @actor_worker @process_payroll @operation_update @condition_country_specific @coverage_unknown
    Scenario: Change payment information
      # Research basis: payroll information or employer duties are distinct from a system's payment-details workflow. [IRS payroll outsourcing duties](https://www.irs.gov/businesses/small-businesses-self-employed/outsourcing-payroll-duties)
      Given the employee has already submitted payment information
      When the employee changes the information
      Then the employee is told whether the change was received or when it takes effect
      # Research: verify cutoff, correction, verification, notification rules by payroll process or jurisdiction.

    @actor_worker @process_benefits @condition_country_specific @coverage_unknown
    Scenario: Review available benefit enrollment steps
      # Legal source: retirement-plan terms or sponsor duties depend on the plan or employer. [IRS plan sponsor responsibilities](https://www.irs.gov/retirement-plans/plan-sponsor/a-plan-sponsors-responsibilities)
      Given benefits are offered to the employee under the applicable plan
      When the employee receives enrollment instructions
      Then the employee can identify the plan, enrollment deadline or contact for questions
      # Research: verify plan eligibility, enrollment window, required disclosures, whether enrollment is part of onboarding or a separate process.

    @actor_worker @process_communication @operation_notify @evidence_domain_reference @coverage_partial
    Scenario: Receive role-relevant induction information
      # Process source: induction includes role-relevant information; delivery timing or channel remain employer-specific. [CIPD employee induction](https://www.cipd.org/en/knowledge/guides/employee-induction/)
      Given the employer has prepared induction information for the employee's role
      When the employee approaches the agreed start date
      Then the employee receives relevant first-day information through the employer's chosen channel
      # Research: confirm channel, timing, accessibility, whether information delivery is automated or manual.

    @actor_worker @process_work_authorization @operation_create @condition_country_specific @jurisdiction_us @evidence_government_guidance @coverage_partial
    Scenario: Complete the employee section of a United States work-authorization form
      # United States federal rule: the employee completes the required section no later than the first day of employment; the form process does not allow document demands based on citizenship or national origin. [USCIS Form I-9 instructions](https://www.uscis.gov/sites/default/files/document/forms/i-9instr.pdf)
      Given the employee has accepted an offer; the employer's United States process requires Form I-9
      When the employee completes the employee section by the first day of employment
      Then the employee can see that the section was submitted; any remaining step belongs to the employer
      # Legal scope: United States federal law only. Do not generalize to other jurisdictions or evidence requirements.

    @actor_worker @process_access @operation_receive @evidence_domain_reference @coverage_suggested
    Scenario: Receive start instructions or assigned equipment
      # Process source: induction commonly introduces role, organization, team; equipment handoff is a generic process candidate, not a legal duty. [CIPD employee induction](https://www.cipd.org/en/knowledge/guides/employee-induction/); [APQC Cross-Industry PCF](https://www.apqc.org/resource-library/resource-listing/apqc-process-classification-framework-pcf-cross-industry-pdf-13)
      Given the organization has arranged role-relevant orientation; any equipment assigned to the employee is arranged
      When the employee reviews the start instructions
      Then the employee can identify the orientation plan, equipment handoff, contact for missing items

    @actor_worker @process_training @operation_complete @evidence_government_guidance @jurisdiction_us @coverage_partial
    Scenario: Complete required hazard training at assignment
      # United States OSHA Hazard Communication Standard: training is required at initial assignment to an area with hazardous chemicals; also when a new hazard is introduced. [29 C.F.R. § 1910.1200(h)](https://www.osha.gov/laws-regs/regulations/standardnumber/1910/1910.1200)
      Given the employee is assigned to an area with hazardous chemicals; required training is outstanding
      When the employee completes the required training at the initial assignment
      Then the employee can identify the relevant safety instructions or remaining training
      # This specific standard is not a universal onboarding prerequisite; other hazards have separate rules.

    @actor_worker @process_workforce_record @operation_update @condition_effective_date @coverage_suggested
    Scenario: Report a changed start date
      # Process context: the date can affect hiring; onboarding handoffs, exact update, notice rules are organization-specific. [APQC Cross-Industry PCF](https://www.apqc.org/resource-library/resource-listing/apqc-process-classification-framework-pcf-cross-industry-pdf-13)
      Given the employee's agreed start date has changed
      When the employee reports the new date to the employer
      Then the employee can identify whether the change was received; who will confirm updated instructions

    @actor_worker @process_workforce_record @operation_update @outcome_blocked @coverage_suggested
    Scenario: Correct onboarding information that was submitted incorrectly
      # United Kingdom privacy source: individuals can ask an organization to correct inaccurate personal data; applicability depends on jurisdiction or data controller. [ICO right to get your data corrected](https://ico.org.uk/for-the-public/your-right-to-get-your-data-corrected/)
      Given the employee finds an error in personal information submitted during onboarding
      When the employee asks the responsible contact to correct it
      Then the employee can identify the request status or route for resolving a disputed correction


    @actor_worker @process_documents @outcome_blocked @coverage_unknown
    Scenario: Resolve an onboarding task that cannot be completed
      # Research basis: recovery or start-date effects are organization-specific; this general induction source does not establish them. [CIPD employee induction](https://www.cipd.org/en/knowledge/guides/employee-induction/)
      Given an employee cannot complete a required onboarding task
      When the employee reports the problem to the responsible contact
      Then the employee can identify the next step; whether the task affects their start
      # Research: document support ownership, escalation, temporary alternatives, start-date impact without assuming a universal work restriction.
