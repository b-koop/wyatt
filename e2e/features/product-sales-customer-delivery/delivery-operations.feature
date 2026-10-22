@lifecycle_active_work @platform_erp
Feature: Fulfill customer orders or services

  @important
  @actor_warehouse @process_order_management @operation_fulfill @evidence_domain_reference @coverage_suggested
  Scenario: Start fulfillment for a confirmed order
    Given an order has been accepted with confirmed requirements plus a delivery commitment
    When the delivery team begins fulfillment
    Then the fulfillment team can see the committed requirements, including the due date
    And the order status reflects that fulfillment has started
    # Process framing: https://www.apqc.org/What-Is-Order-to-Cash

  @actor_production_ops @process_supply_chain @operation_reject @evidence_domain_reference @coverage_suggested
  Scenario: Report an unavailable supply or delivery capacity
    Given a confirmed order cannot be fulfilled with available supply or capacity
    When the delivery team records the constraint
    Then the order is flagged for customer review by the order owner
    And no replacement delivery date is represented as agreed until confirmed
    # Process framing: https://www.apqc.org/What-Is-Order-to-Cash

  @actor_warehouse @process_order_management @operation_notify @evidence_domain_reference @coverage_suggested
  Scenario: Report a failed delivery attempt
    Given a carrier or service team reports that an accepted delivery did not reach the customer
    When the delivery team records the failed attempt
    Then the customer-facing order status identifies that delivery was not completed
    And the responsible team can review the reason, then identify the next available action
    # Process framing: https://www.apqc.org/What-Is-Order-to-Cash

  @actor_sales @process_order_management @operation_update @evidence_domain_reference @coverage_suggested
  Scenario: Apply an approved order change to fulfillment
    Given an order change has been approved before fulfillment is complete
    When the delivery owner applies the approved change
    Then the delivery team can distinguish the revised requirements from the superseded details
    And the customer-facing status reflects the revised commitment
    # Process framing: https://www.apqc.org/What-Is-Order-to-Cash
