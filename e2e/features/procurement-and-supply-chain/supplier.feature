@platform_erp @process_procurement
Feature: Respond to purchase orders

  # Generic supplier-side workflow proposal; public process framework does not establish software behavior or supplier portal availability.
  # Source: https://www.cips.org/intelligence-hub/procurement/procurement-supply-cycle
  @actor_supplier @operation_review @evidence_domain_reference @coverage_suggested
  @important
  Scenario: Confirm an order with its delivery date
    Given the supplier receives purchase order PO-104 for 12 safety glasses
    When the supplier confirms the order with a delivery date
    Then the buyer can see the supplier's confirmation with the stated delivery date

  @actor_supplier @operation_update @evidence_domain_reference @coverage_suggested
  Scenario: Notify the buyer of a late delivery
    Given the supplier expects order PO-104 to arrive after its agreed delivery date
    When the supplier reports the delay with a revised date
    Then the buyer can see the delay, revised date against PO-104

  @actor_supplier @operation_invoice @process_finance @evidence_domain_reference @coverage_partial
  Scenario: Submit an invoice for delivered goods
    Given the supplier delivered 8 of the 12 units on PO-104
    When the supplier submits an invoice for the 8 delivered units
    Then the invoice is available for review against the order, recorded receipt
