@worker_employee
Feature: Employee pay records; tax records
  These scenarios describe generic payroll candidates, not verified platform behavior.

  Rule: Pay results follow the applicable employer process. Tax records follow the applicable jurisdiction.

    @actor_worker @process_payroll @operation_review @evidence_domain_reference @coverage_suggested
    @important
    Scenario: Review a pay statement
      # Process taxonomy: https://www.apqc.org/resource-library/resource-listing/apqc-process-classification-framework-pcf-cross-industry-pdf-13
      Given an employee has a completed payroll period
      When the employee reviews the available pay statement
      Then the employee can compare listed earnings, deductions, plus net pay
      And the employer's process determines which statement details are available

    @actor_worker @process_tax_document @jurisdiction_us @evidence_government_guidance @coverage_partial
    Scenario: Receive a U.S. wage statement for tax year 2025
      # Tax-year 2025 instructions: https://www.irs.gov/pub/irs-prior/iw2w3--2025.pdf
      Given a person is an employee for U.S. federal tax reporting for tax year 2025
      When the employer furnishes the applicable wage statement
      Then the person receives Form W-2 under the applicable IRS instructions
      And electronic furnishing follows applicable consent rules, plus access rules

    @actor_worker @process_tax_document @operation_amend @jurisdiction_us @evidence_government_guidance @coverage_suggested
    Scenario: Report an apparent wage statement error
      # 2025 Form W-2c instructions: https://www.irs.gov/pub/irs-prior/iw2w3--2025.pdf
      Given an employee finds a possible error on a filed U.S. Form W-2
      When the employee contacts the employer or payer
      Then the responsible filer reviews whether correction is required
      And any correction follows applicable IRS instructions
