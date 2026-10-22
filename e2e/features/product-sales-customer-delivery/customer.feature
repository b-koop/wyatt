@lifecycle_active_work @platform_generic
Feature: Review an order; request customer support

  @important
  @actor_customer @process_order_management @operation_review @evidence_domain_reference @coverage_suggested
  Scenario: Review an accepted order
    Given a customer has an order reference
    When the customer asks for the current order status
    Then the customer receives the confirmed order details, including the latest known status
    # Process framing: https://www.apqc.org/What-Is-Order-to-Cash

  @actor_customer @process_order_management @operation_amend @evidence_domain_reference @coverage_suggested
  Scenario: Request an order change
    Given a customer has an order that is awaiting fulfillment
    When the customer requests a change to the order
    Then the customer receives confirmation that the request is pending review
    And the original order remains distinguishable from any approved change
    # Process framing: https://www.apqc.org/What-Is-Order-to-Cash

  @actor_customer @process_communication @operation_create @evidence_standard @coverage_partial
  Scenario: Submit a customer request through an accessible channel
    Given a customer needs to ask about an order using assistive technology
    When the customer completes the request form by keyboard
    Then the field labels, plus instructions, identify the information requested
    And any error identifies the field, then explains how to correct it
    And the customer can perceive the submission confirmation
    # WCAG 2.2: https://www.w3.org/TR/WCAG22/ (criteria 2.1.1, 3.3.2, 3.3.1, 4.1.3)

  @actor_customer @process_sales @operation_cancel @jurisdiction_us @condition_country_specific @outcome_cancelled @evidence_regulation @coverage_confirmed
  Scenario: Cancel a U.S. merchandise order after shipment delay notice
    Given a consumer has a U.S. merchandise order that cannot ship by the applicable deadline
    When the consumer cancels instead of consenting to the revised shipment date
    Then the seller records the cancellation; the consumer receives a prompt refund under the applicable rule
    # U.S. federal scope: https://www.ecfr.gov/current/title-16/chapter-I/subchapter-B/part-435
    # Guidance: https://consumer.ftc.gov/consumer-alerts/2022/12/what-do-if-your-online-order-never-arrives
