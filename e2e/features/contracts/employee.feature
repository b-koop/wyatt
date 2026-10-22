@lifecycle_recruitment @worker_employee
Feature: Employee contracts
Contract drafting/signing steps are role-based process candidates. Availability, country rules, approval gates, activation behavior remain unknown unless verified for a specific service in a defined jurisdiction.

  @actor_people_ops @process_agreement @operation_create @coverage_suggested @jurisdiction_unknown
  Scenario: Prepare an employee agreement for review
    # Research basis: generic human-capital process taxonomy only, not a product workflow. [APQC Cross-Industry PCF, Version 8.0](https://www.apqc.org/resource-library/resource-listing/apqc-process-classification-framework-pcf-cross-industry-pdf-13)
    Given a people operations administrator needs an employee agreement for a stated work location
    When the administrator records worker details, role, location, then proposed terms
    Then the agreement is available for review before it is sent or signed

  @actor_worker @process_agreement @operation_sign @coverage_suggested @jurisdiction_unknown
  Scenario: Review an employee agreement before signing
    # Research basis: this is a proposed agreement-review step, not a universal legal requirement or system feature. [15 U.S.C. § 7001](https://uscode.house.gov/us/usc/119-118/t15/s7001/)
    Given an employee receives proposed agreement terms
    When the employee reviews the terms
    Then the employee can identify whether the agreement awaits their decision; the agreement governs signature sequence, while applicable law governs legal effect.

  @actor_people_ops @process_agreement @operation_update @coverage_suggested @jurisdiction_unknown
  Scenario: Correct an employee agreement after a location change
    # Research basis: workforce changes need process review; this taxonomy does not determine required contract terms. [APQC Cross-Industry PCF, Version 8.0](https://www.apqc.org/resource-library/resource-listing/apqc-process-classification-framework-pcf-cross-industry-pdf-13)
    Given an employee's stated work location changes before the agreement is finalized
    When a people operations administrator reviews the agreement
    Then the administrator can identify that location-specific terms may need review; correction steps, approval requirements, or signature process remain to be established.

  @actor_people_ops @process_agreement @operation_review @coverage_suggested @jurisdiction_unknown
  Scenario: Send the approved version to the named employee
    # Research basis: a proposed control to prevent party or version mismatch; no universal system behavior is established. [APQC Cross-Industry PCF, Version 8.0](https://www.apqc.org/resource-library/resource-listing/apqc-process-classification-framework-pcf-cross-industry-pdf-13)
    Given an employee agreement has a named party alongside a reviewed version
    When a people operations administrator prepares it for signature
    Then the identified signer is clear, as is the version presented; this check does not represent the agreement as signed or legally valid.

  @actor_worker @process_agreement @operation_sign @coverage_suggested @jurisdiction_unknown
  Scenario: Complete an employee agreement signature
    # Research basis: electronic-signature effect depends on jurisdiction-specific transaction rules; electronic form alone does not establish validity. [15 U.S.C. § 7001](https://uscode.house.gov/us/usc/119-118/t15/s7001/); [eIDAS Article 25](https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=CELEX%3A02014R0910-20241018)
    Given an employee has reviewed the identified agreement version
    When the employee completes the requested signature
    Then the recorded response identifies the signed version alongside signing status; the record does not by itself establish enforceability or the agreement's effective date.

  @actor_worker @process_agreement @operation_sign @coverage_suggested @jurisdiction_unknown
  Scenario: Decline an employee agreement
    # Research basis: proposed response handling; signature effect depends on applicable law as well as the agreement. [15 U.S.C. § 7001](https://uscode.house.gov/us/usc/119-118/t15/s7001/)
    Given an employee has received an unsigned proposed agreement
    When the employee declines to sign it
    Then the agreement is not presented as signed by that employee; the employer's next action or any offer consequences remain to be established.

  @actor_worker @process_agreement @operation_sign @coverage_suggested @jurisdiction_unknown
  Scenario: Report a failed electronic signature
    # Research basis: legal effect depends on the transaction's jurisdiction; this scenario proposes visible exception handling. [15 U.S.C. § 7001](https://uscode.house.gov/us/usc/119-118/t15/s7001/)
    Given an employee attempts to sign an agreement electronically
    When the signature process reports a failure
    Then the employee can distinguish the failed attempt from a completed signature; a retry or alternate signing route is not assumed.

  @actor_worker @process_agreement @operation_review @coverage_suggested @jurisdiction_unknown
  Scenario: Identify an expired offer
    # Research basis: expiry terms depend on the offer under applicable law; APQC is process taxonomy, not evidence of a universal deadline. [APQC Cross-Industry PCF, Version 8.0](https://www.apqc.org/resource-library/resource-listing/apqc-process-classification-framework-pcf-cross-industry-pdf-13)
    Given an employee receives an offer with a stated response deadline
    When the employee views the offer after that deadline
    Then the offer's stated deadline is distinguishable from its recorded status; expiration does not imply a universal legal outcome.

  @lifecycle_change @actor_worker @process_agreement @operation_amend @coverage_suggested @jurisdiction_unknown
  Scenario: Review a proposed employee amendment
    # Research basis: amendment effect depends on the agreement's terms under applicable law; unsigned changes must not be treated as universally effective. [15 U.S.C. § 7001](https://uscode.house.gov/us/usc/119-118/t15/s7001/)
    Given an employee has an existing agreement alongside a proposed amendment
    When the employee reviews the amendment
    Then the proposed terms are distinguishable from the existing agreement; the amendment is not presented as effective solely because it was prepared.

  @actor_people_ops @process_agreement @operation_review @coverage_suggested @jurisdiction_gb
  Scenario: Check the written statement duty for an employee in Great Britain
    # Legal scope: UK government guidance describes written employment particulars due no later than the first day; eligibility details need review. [GOV.UK, Written statement of employment particulars](https://www.gov.uk/employment-contracts-and-conditions/written-statement-of-employment-particulars)
    Given an employee is engaged in Great Britain
    When a people operations administrator checks the employment documents
    Then the administrator can identify whether the written particulars duty needs to be met by the first day; the agreement workflow does not itself establish legal compliance.

