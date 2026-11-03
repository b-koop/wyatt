@platform_erp @process_procurement
Feature: Request goods or services

  # Candidate workflow aligned to the CIPS procurement supply cycle; this source does not define universal organizational approval rules.
  # Source: https://www.cips.org/intelligence-hub/procurement/procurement-supply-cycle
  @actor_requester @operation_create @evidence_domain_reference @coverage_suggested @id-procurement-001 @accepted
  @important
  Scenario: Submit a request for a defined business need
    Given a requester needs 12 safety glasses for the North Plant work site
    When the requester submits the item, quantity, need date, and business reason
    Then the request is recorded for review with the requested delivery date and purpose

  # Source: https://www.cips.org/intelligence-hub/procurement/procurement-supply-cycle
  @actor_worker @operation_create @evidence_domain_reference @coverage_suggested @id-procurement-002 @accepted
  Scenario: Identify a request that bypasses purchasing controls
    Given a requester has already promised a supplier an order for 12 safety glasses for the North Plant without approval
    When the requester records the purchase request with a need date and business reason
    Then the request is marked as an unauthorized commitment for review rather than represented as an approved order

  # Organizational thresholds plus the treatment of unauthorized commitments vary; no universal rule is asserted.
  # Source: https://www.cips.org/intelligence-hub/procurement/procurement-supply-cycle
  @actor_requester @operation_create @evidence_domain_reference @coverage_partial @id-procurement-003 @accepted
  Scenario: Request an item without a required business detail
    Given a request for 12 safety glasses has no delivery location
    When the requester submits the request
    Then the request is returned with the missing delivery location identified
