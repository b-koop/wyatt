@lifecycle_recruitment @actor_people_ops
Feature: Administer contracts
Administrative actions are generic process candidates, not universal approval or signature sequences. Coverage, permissions, or plan availability are unknown unless verified.

  @worker_employee @process_agreement @operation_review @coverage_suggested @jurisdiction_unknown
  Scenario: Review an employee agreement's progress
    # Research basis: human-capital process taxonomy only; it does not define software status tracking. [APQC Cross-Industry PCF, Version 8.0](https://www.apqc.org/resource-library/resource-listing/apqc-process-classification-framework-pcf-cross-industry-pdf-13)
    Given an employee agreement is being prepared or reviewed
    When a people operations administrator checks its recorded progress
    Then the administrator can distinguish known review or response status from unknown steps

  @worker_contractor @process_approval @operation_review @coverage_suggested @jurisdiction_unknown
  Scenario: Check whether an approval policy applies
    # Research basis: approval is an organizational policy choice, not a universal legal or system requirement. [APQC Cross-Industry PCF, Version 8.0](https://www.apqc.org/resource-library/resource-listing/apqc-process-classification-framework-pcf-cross-industry-pdf-13)
    Given an administrator prepares a proposed contractor agreement
    When the administrator checks the applicable organizational policy
    Then any required review is identified before sending the agreement; the policy does not establish a universal legal requirement or product workflow.

  @worker_employee @process_agreement @operation_update @coverage_suggested @jurisdiction_unknown
  Scenario: Review a proposed employee agreement correction
    # Research basis: human-capital process taxonomy only; it does not determine contract terms or corrections. [APQC Cross-Industry PCF, Version 8.0](https://www.apqc.org/resource-library/resource-listing/apqc-process-classification-framework-pcf-cross-industry-pdf-13)
    Given a proposed employee agreement contains information that may need correction
    When a people operations administrator reviews the proposed change
    Then the administrator can identify the affected terms for review; approval or signature requirements remain unknown, as does effective timing.

  @lifecycle_change @actor_people_ops @process_agreement @operation_review @coverage_suggested @jurisdiction_unknown
  Scenario: Review an agreement before renewal
    # Research basis: renewal terms, including deadlines, depend on the agreement under applicable law; this is a proposed administrative checkpoint. [APQC Cross-Industry PCF, Version 8.0](https://www.apqc.org/resource-library/resource-listing/apqc-process-classification-framework-pcf-cross-industry-pdf-13)
    Given an employee or contractor agreement has a stated end date
    When a people operations administrator reviews the agreement for renewal
    Then the recorded end date is distinguishable from proposed renewal terms; an administrative reminder does not imply continuation.

  @lifecycle_offboarding @actor_people_ops @process_agreement @operation_terminate @coverage_suggested @jurisdiction_unknown
  Scenario: Record a proposed agreement termination
    # Research basis: termination workflow is a candidate process, not a determination of legal rights. [APQC Cross-Industry PCF, Version 8.0](https://www.apqc.org/resource-library/resource-listing/apqc-process-classification-framework-pcf-cross-industry-pdf-13)
    Given an authorized administrator has a proposed end date with a reason
    When the administrator records the proposed termination
    Then the proposed end date is distinguishable from a completed termination; notice, final payment, or access actions remain subject to applicable rules or policy.

  @actor_people_ops @process_documents @operation_export @coverage_suggested @jurisdiction_unknown
  Scenario: Limit agreement access to an authorized administrator
    # Research basis: GDPR requires appropriate security measures where applicable, but does not define a universal role model. [GDPR, Article 32](https://eur-lex.europa.eu/eli/reg/2016/679/oj)
    Given an administrator is not authorized to access a worker's agreement
    When the administrator requests the agreement
    Then the agreement content is not disclosed to that administrator; the authorization rule alongside the exception process remains to be established.

  @actor_people_ops @process_documents @operation_review @coverage_suggested @jurisdiction_unknown
  Scenario: Review an agreement subject to a retention limit
    # Research basis: GDPR requires storage limitation where applicable, but does not set a universal contract-retention period. [GDPR, Article 5](https://eur-lex.europa.eu/eli/reg/2016/679/oj)
    Given an agreement has reached its applicable retention review date
    When a records administrator reviews its disposition
    Then the record is identified for a retention decision; deletion or legal holds depend on applicable law, while policy determines required preservation.
