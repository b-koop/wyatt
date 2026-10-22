@lifecycle_active_work @worker_unknown @platform_generic
Feature: Request cross-team work, then track it
  Describe generic workflow candidates, not a guarantee that a system offers them.

  @important
  @actor_worker @process_workflow @operation_create @coverage_suggested @evidence_domain_reference
  Scenario: Submit a request with the information needed for a decision
    # APQC classifies cross-industry processes but does not prescribe a request form or routing rule. [APQC Cross-Industry PCF](https://www.apqc.org/resource-library/resource-listing/apqc-process-classification-framework-pcf-cross-industry-pdf-13)
    Given a worker needs an action from another business area
    When the worker submits the request with its supporting information
    Then the worker can see that the request was received, along with the owner of the next step

  @actor_worker @process_workflow @process_approval @operation_review @coverage_suggested @evidence_domain_reference
  Scenario: Track a request awaiting a decision
    # Workflow status plus communication are generic process proposals, not established product behavior. [APQC Cross-Industry PCF](https://www.apqc.org/resource-library/resource-listing/apqc-process-classification-framework-pcf-cross-industry-pdf-13)
    Given a worker has submitted a request that needs review
    When the worker checks the request status
    Then the worker can distinguish a pending decision from a completed decision
    And the worker can see whether more information is needed

  @actor_worker @process_access @operation_review @coverage_partial @evidence_standard
  Scenario: See a privacy-safe explanation when access is limited
    # GDPR principles for data minimisation, integrity, confidentiality apply within the law's scope; they do not define a product message. [GDPR, Articles 5, 32](https://eur-lex.europa.eu/eli/reg/2016/679/oj)
    Given a worker can view a request but cannot view all of its supporting information
    When the worker opens the request
    Then the worker sees only information they are authorized to view
    And the worker can see how to request access or help without receiving restricted details
