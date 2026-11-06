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

  @actor_worker @process_finance @operation_create @platform_generic @coverage_partial @id-finance-004 @accepted
  Scenario: Identify a possible duplicate claim
    Given an employee has already submitted a claim with a transaction date, currency, and amount
    When the employee submits another claim with the same transaction date, currency, and amount
    Then the employee can see the new claim flagged as a possible duplicate while it remains pending review

  @actor_worker @process_finance @operation_review @platform_generic @coverage_partial @id-finance-002 @accepted
  Scenario: Review claim currency alongside transaction date
    # Currency conversion plus date recognition require organizational accounting rules alongside tax rules; no universal rate or date rule is asserted. [IAS 21](https://www.ifrs.org/issued-standards/list-of-standards/ias-21-the-effects-of-changes-in-foreign-exchange-rates/)
    Given an employee submits a claim in a currency different from the organization's reporting currency
    When the employee reviews the claim details
    Then the employee can see the original amount, currency, transaction date, plus any confirmed conversion basis

  @actor_reviewer @process_finance @operation_review @platform_generic @coverage_partial @id-finance-005 @accepted
  Scenario: Return an expense claim with a reason
    Given an employee has submitted an expense claim for review
    When a reviewer returns the claim with a reason
    Then the employee can see the claim returned with the reason in its decision history

  @actor_worker @process_finance @operation_review @platform_generic @coverage_partial @id-finance-006 @accepted
  Scenario: Correct a returned expense claim
    Given a reviewer has returned an employee's expense claim with a reason
    When the employee corrects the claim's purpose and receipt evidence
    Then the employee can see the revised claim pending review with its original submission and return reason in the decision history
