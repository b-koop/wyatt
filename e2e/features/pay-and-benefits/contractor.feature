@worker_contractor
Feature: Contractor compensation, tax reporting
  Contract terms plus jurisdiction determine the applicable process; no platform behavior is implied.

  Rule: Contractor payment, employee wages, tax reporting remain distinct classifications.

    @actor_contractor @process_finance @operation_invoice @evidence_domain_reference @coverage_suggested
    @important
    Scenario: Submit an invoice for contracted work
      # Process reference: https://www.apqc.org/resource-library/resource-listing/apqc-process-classification-framework-pcf-cross-industry-pdf-13
      Given a contractor agreement requires an invoice for completed work
      When the contractor submits an invoice under the agreement
      Then the payer can review the claimed amount against the agreed terms

    @actor_customer @process_finance @operation_approve @evidence_domain_reference @coverage_suggested
    Scenario: Approve a reviewed contractor invoice
      # Process reference: https://www.apqc.org/resource-library/resource-listing/apqc-process-classification-framework-pcf-cross-industry-pdf-13
      Given a submitted contractor invoice has no unresolved discrepancy
      When an authorized payer approves the invoice
      Then invoice approval is distinguishable from payment transfer or receipt

    @actor_contractor @process_finance @operation_review @evidence_domain_reference @coverage_suggested
    Scenario: Resolve a disputed contractor invoice
      # Process reference: https://www.apqc.org/resource-library/resource-listing/apqc-process-classification-framework-pcf-cross-industry-pdf-13
      Given a payer identifies a discrepancy in a contractor invoice
      When the payer asks the contractor to clarify the discrepancy
      Then the invoice remains distinguishable as disputed until the parties resolve it

    @actor_people_ops @process_tax_document @jurisdiction_us @evidence_government_guidance @coverage_partial
    Scenario: Determine U.S. contractor information reporting for tax year 2025
      # Sources: https://www.irs.gov/businesses/small-businesses-self-employed/independent-contractor-self-employed-or-employee ; https://www.irs.gov/businesses/small-businesses-self-employed/reporting-payments-to-independent-contractors
      Given a payer made payments to a worker in the United States during tax year 2025
      When the payer determines federal information reporting
      Then the payer considers the actual working relationship plus current tax-year instructions; neither a contract label nor an account type alone determines worker status or form
