@actor_people_ops
Feature: Administer payroll, compensation, tax reporting
  These scenarios describe generic process candidates, not verified platform capabilities.

  Rule: Administrators act within assigned authority; applicable policy, contract terms, applicable law govern.

    @worker_employee @process_payroll @operation_review @evidence_domain_reference @coverage_suggested
    @important
    Scenario: Review payroll inputs before calculation
      # Process reference: https://www.apqc.org/resource-library/resource-listing/apqc-process-classification-framework-pcf-cross-industry-pdf-13
      Given employee pay inputs plus approved compensation changes are available for a pay period
      When an authorized payroll administrator reviews the inputs
      Then missing or inconsistent items are visible for resolution before calculation

    @worker_employee @process_payroll @process_approval @operation_approve @evidence_domain_reference @coverage_suggested
    Scenario: Approve reviewed payroll results
      # Process reference: https://www.apqc.org/resource-library/resource-listing/apqc-process-classification-framework-pcf-cross-industry-pdf-13
      Given calculated payroll results have completed review
      When an authorized approver records a decision
      Then the decision is distinguishable from payment execution

    @worker_employee @process_payroll @operation_pay @evidence_domain_reference @coverage_suggested
    Scenario: Track a payroll payment that has not completed
      # Process reference: https://www.apqc.org/resource-library/resource-listing/apqc-process-classification-framework-pcf-cross-industry-pdf-13
      Given approved payroll is awaiting payment confirmation
      When an administrator checks its payment status
      Then the status distinguishes pending, completed, unresolved payment outcomes
      And no transfer or recovery behavior is assumed

    @worker_employee @process_tax_document @operation_file @jurisdiction_us @evidence_government_guidance @coverage_partial
    Scenario: Review U.S. wage records for tax reporting in tax year 2025
      # Sources: 2025 IRS Forms W-2/W-3/W-2c instructions https://www.irs.gov/pub/irs-prior/iw2w3--2025.pdf ; https://www.irs.gov/businesses/small-businesses-self-employed/outsourcing-payroll-duties
      Given an employer has U.S. payroll reporting duties for tax year 2025
      When an authorized administrator reviews the reporting records
      Then the employer applies the relevant current-year IRS instructions
      And a payroll service does not by itself remove the employer's duties

    @worker_employee @process_tax_document @operation_amend @jurisdiction_us @evidence_government_guidance @coverage_partial
    Scenario: Correct a filed U.S. wage statement
      # Tax-year 2025 instructions: https://www.irs.gov/pub/irs-prior/iw2w3--2025.pdf
      Given the responsible filer confirms an error on a filed Form W-2
      When the filer processes a correction
      Then the correction follows applicable Form W-2c instructions
      And the correction remains traceable with its approval history under the employer's records process
