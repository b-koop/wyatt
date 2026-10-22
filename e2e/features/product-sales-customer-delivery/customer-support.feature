@lifecycle_active_work @platform_generic
Feature: Resolve customer support requests

  @important
  @actor_customer @process_communication @operation_create @evidence_domain_reference @coverage_suggested
  Scenario: Submit a support request about a delivery
    Given a customer has an order with a delivery exception
    When the customer submits a support request with the order reference
    Then the customer receives a request reference, including current status
    And the request is available to an assigned support owner
    # Process framing: https://www.apqc.org/What-Is-Order-to-Cash

  @actor_customer @process_communication @operation_notify @evidence_domain_reference @coverage_suggested
  Scenario: Escalate an unresolved support request
    Given a customer request remains unresolved after the response commitment communicated to the customer
    When the customer asks for escalation
    Then the request is routed to a person with authority to review the unresolved issue
    And the customer receives the escalation status, plus next update expectation
    # Service-process framework: https://www.apqc.org/What-Are-the-Main-Types-of-Core-Business-Processes-and-How-Do-They-Impact-Overall-Performance

  @actor_customer @process_communication @operation_update @evidence_standard @coverage_partial
  Scenario: Correct an inaccessible support form error
    Given a customer uses a keyboard with a screen reader to submit a support request
    And a required field is incomplete
    When the customer attempts to submit the request
    Then the form identifies the incomplete field in text, then associates the error with that field
    And focus or a status message makes the error available to assistive technology
    # WCAG 2.2: https://www.w3.org/TR/WCAG22/ (criteria 2.1.1, 3.3.1, 4.1.3)

  @actor_customer @process_communication @operation_complete @evidence_domain_reference @coverage_suggested
  Scenario: Close a resolved customer request
    Given a support owner has provided a resolution that the customer can review
    When the support owner closes the request
    Then the customer can see the resolution, including closure status
    And the request remains available under the organization's retention policy
    # Service-process framework: https://www.apqc.org/What-Are-the-Main-Types-of-Core-Business-Processes-and-How-Do-They-Impact-Overall-Performance
