@platform_erp @process_procurement @process_approval
Feature: Approve purchasing commitments

  # CIPS describes the procurement/supply stages; organizations set approval limits, including separation-of-duty rules.
  # Source: https://www.cips.org/intelligence-hub/procurement/procurement-supply-cycle
  # Approval authorizes order preparation only; it does not create a purchase order or supplier commitment.
  @actor_approver @operation_approve @evidence_domain_reference @coverage_suggested
  @important
  Scenario: Approve a complete purchase request
    Given a request for 12 safety glasses includes a business reason, delivery location, and estimated cost
    And the approver is authorized under the organization's purchasing policy
    When the approver approves the request
    Then the request is recorded as approved for order preparation
    And no purchase order or supplier payment is implied

  # A requester beyond this approver's authority remains pending for an authorized decision.
  # Source: https://www.cips.org/intelligence-hub/procurement/procurement-supply-cycle
  @actor_approver @operation_review @evidence_domain_reference @coverage_suggested
  Scenario: Route a purchase request beyond the approver's authority
    Given a purchase request exceeds the approver's delegated authority
    When the approver attempts to approve the request
    Then the request remains unapproved and is routed to an authorized approver
    And the requester can see that the request is awaiting an authorized decision

  @actor_approver @operation_review @evidence_domain_reference @coverage_partial
  Scenario: Return a request with insufficient evidence
    Given a request for a safety-critical item does not identify the required specification
    When the approver returns the request for clarification
    Then the request is not approved
    And the exact missing specification is visible to the requester
