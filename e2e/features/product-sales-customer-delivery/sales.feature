@lifecycle_active_work @platform_erp
Feature: Manage sales, customer orders

  @important
  @actor_sales @process_sales @operation_create @evidence_domain_reference @coverage_suggested
  Scenario: Confirm an order with available supply
    Given a customer has selected an offered product with the order details supplied
    When the sales representative submits the order
    Then the customer receives an order reference, including the agreed order details
    And the order is available to the team responsible for fulfillment
    # Process framing: https://www.apqc.org/What-Is-Order-to-Cash

  @actor_sales @process_order_management @operation_update @evidence_domain_reference @coverage_suggested
  Scenario: Request a change to an accepted order
    Given a customer has an accepted order that has not yet been fulfilled
    When the customer requests a change to quantity or delivery timing
    Then the customer receives the change request status
    And the order owner can review the request against accepted terms, including fulfillment state
    # Process framing: https://www.apqc.org/What-Is-Order-to-Cash

  @actor_sales @process_order_management @operation_reject @evidence_domain_reference @coverage_suggested
  Scenario: Decline an order when supply or capacity is unavailable
    Given a customer requests an offering for a date when supply or delivery capacity is unavailable
    When the sales representative checks availability
    Then the customer is told that the requested order cannot be confirmed as requested
    And any alternative is presented as an option rather than a confirmed commitment
    # Process framing: https://www.apqc.org/What-Is-Order-to-Cash

  @actor_sales @process_order_management @operation_cancel @jurisdiction_us @condition_required @outcome_cancelled @evidence_regulation @coverage_confirmed
  Scenario: Offer a choice when a U.S. merchandise shipment will be delayed
    Given a U.S. seller accepted a consumer merchandise order with an applicable shipment deadline
    And the seller cannot ship by that deadline
    When the seller notifies the consumer of the delay
    Then the notice states a revised shipment date, giving the consumer a way to consent to the delay or cancel
    And a cancellation results in a prompt refund under the applicable rule
    # U.S. federal scope: https://www.ecfr.gov/current/title-16/chapter-I/subchapter-B/part-435
    # Guidance: https://consumer.ftc.gov/articles/what-do-if-youre-billed-things-you-never-got-or-you-get-unordered-products
