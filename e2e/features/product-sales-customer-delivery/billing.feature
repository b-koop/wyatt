@lifecycle_active_work @platform_erp
Feature: Hand off completed orders for billing

  @important
  @actor_system @process_finance @operation_invoice @evidence_domain_reference @coverage_suggested
  Scenario: Hand off a completed delivery for billing review
    Given an order has a recorded delivery or service completion
    When the responsible team sends the completion for billing review
    Then the billing team can see the order terms, including completion evidence
    And the completion remains distinguishable from an invoice or payment
    # Process framing: https://www.apqc.org/What-Is-Order-to-Cash

  @actor_customer @process_finance @operation_review @evidence_domain_reference @coverage_suggested
  Scenario: Raise a billing dispute
    Given a customer has received an invoice that the customer believes does not match the accepted order or recorded delivery
    When the customer submits a billing dispute with the invoice reference plus reason
    Then the customer receives a reference, with confirmation of the disputed amount
    And the billing team can review the invoice plus order terms, with delivery evidence
    # Process framing: https://www.apqc.org/What-Is-Order-to-Cash

  @actor_customer @process_finance @operation_reconcile @jurisdiction_us @condition_country_specific @evidence_regulation @coverage_confirmed
  Scenario: Notify a U.S. credit-card issuer about a qualifying billing error
    Given a consumer identifies a qualifying billing error on a U.S. credit-card statement
    When the consumer sends a written notice to the issuer's billing-inquiry address within the applicable 60-day period
    Then the issuer follows the applicable acknowledgment, plus investigation duties
    And the consumer can identify undisputed amounts that remain payable
    # U.S. federal law: https://uscode.house.gov/view.xhtml?req=granuleid:USC-prelim-title15-section1666&num=0&edition=prelim
    # Regulation Z: https://www.consumerfinance.gov/rules-policy/regulations/1026/13/
    # This scenario concerns an issuer's statutory duties, not a merchant's billing process.
