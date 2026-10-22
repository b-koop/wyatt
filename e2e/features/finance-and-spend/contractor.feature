@lifecycle_active_work @worker_contractor
Feature: Contractor invoice submission, payment status
  Generic process candidates; actual duties vary by contract, worker classification, or jurisdiction.

  @actor_contractor @process_finance @operation_invoice @platform_generic @coverage_suggested
  Scenario: Submit an invoice for contracted work
    # APQC classifies procure-to-pay; its financial resources category does not establish invoice software behavior. [APQC Cross-Industry PCF](https://www.apqc.org/resource-library/resource-listing/apqc-process-classification-framework-pcf-cross-industry-pdf-13)
    Given a contractor has completed work covered by an agreement
    When the contractor submits an invoice with the agreed identifying details
    Then the contractor can see whether the invoice is received, with review pending

  @actor_contractor @process_finance @operation_review @platform_generic @coverage_partial
  Scenario: Respond to an invoice returned for correction
    # Correction requirements, including timelines, depend on the contract. Applicable law also affects them. [APQC Cross-Industry PCF](https://www.apqc.org/resource-library/resource-listing/apqc-process-classification-framework-pcf-cross-industry-pdf-13)
    Given an invoice reviewer has returned an invoice with a reason
    When the contractor submits a corrected invoice
    Then the contractor can see the corrected invoice status, plus the prior decision

  @actor_contractor @process_finance @operation_pay @platform_generic @coverage_partial
  Scenario: Check a rejected invoice payment
    # A process taxonomy does not establish payment timing or failure recovery. [APQC Cross-Industry PCF](https://www.apqc.org/resource-library/resource-listing/apqc-process-classification-framework-pcf-cross-industry-pdf-13)
    Given an approved invoice has a rejected payment result
    When the contractor checks the invoice payment status
    Then the contractor can see that payment has not completed, plus any next action communicated to them
