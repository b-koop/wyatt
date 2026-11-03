@lifecycle_active_work @worker_employee
Feature: Employee expenses plus reimbursements
  Generic finance workflow candidates; no organization policy or software behavior is assumed.

  @actor_worker @process_finance @operation_create @platform_generic @coverage_suggested @id-finance-001 @accepted
  Scenario: Submit an expense with evidence
    # APQC classifies financial resources plus procure-to-pay processes, not product behavior. [APQC Cross-Industry PCF](https://www.apqc.org/resource-library/resource-listing/apqc-process-classification-framework-pcf-cross-industry-pdf-13)
    Given an employee has incurred a work expense under an applicable organizational process
    When the employee submits the amount, transaction date, currency, purpose, along with any available receipt
    Then the employee can see the submitted claim plus its review status

  @actor_worker @process_finance @operation_create @platform_generic @coverage_partial @id-finance-003 @accepted
  Scenario: Submit an expense when evidence is missing
    # No jurisdiction-neutral rule establishes which expense evidence is mandatory. [APQC Cross-Industry PCF](https://www.apqc.org/resource-library/resource-listing/apqc-process-classification-framework-pcf-cross-industry-pdf-13)
    Given an employee has incurred a work expense but cannot provide a receipt
    When the employee submits the claim with an explanation
    Then the employee can see whether the claim is accepted for review or needs more information

  @actor_worker @process_finance @operation_create @platform_generic @coverage_partial
  Scenario: Identify a possible duplicate claim
    # Duplicate detection criteria plus outcomes are organization-specific, with no rules established by the process taxonomy. [APQC Cross-Industry PCF](https://www.apqc.org/resource-library/resource-listing/apqc-process-classification-framework-pcf-cross-industry-pdf-13)
    Given an employee has already submitted a claim for a transaction
    When the employee submits another claim with matching transaction details
    Then the employee can see whether the new claim is flagged, blocked, or sent for review

  @actor_worker @process_finance @operation_review @platform_generic @coverage_partial @id-finance-002 @accepted
  Scenario: Review claim currency alongside transaction date
    # Currency conversion plus date recognition require organizational accounting rules alongside tax rules; no universal rate or date rule is asserted. [IAS 21](https://www.ifrs.org/issued-standards/list-of-standards/ias-21-the-effects-of-changes-in-foreign-exchange-rates/)
    Given an employee submits a claim in a currency different from the organization's reporting currency
    When the employee reviews the claim details
    Then the employee can see the original amount, currency, transaction date, plus any confirmed conversion basis

  @actor_worker @process_finance @operation_review @platform_generic @coverage_partial
  Scenario: Correct a returned expense claim
    # Correction authority plus resubmission behavior are organization-specific. [APQC Cross-Industry PCF](https://www.apqc.org/resource-library/resource-listing/apqc-process-classification-framework-pcf-cross-industry-pdf-13)
    Given a reviewer has returned an expense claim with a reason
    When the employee submits a correction
    Then the employee can see the revised claim plus its decision history
