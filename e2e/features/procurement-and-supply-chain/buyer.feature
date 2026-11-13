@platform_erp @process_procurement @process_supply_chain
Feature: Supplier sourcing; management

  # Candidate workflow aligned with CIPS sourcing stages; organizational policy, applicable law determine tender methods, award rules.
  # Source: https://www.cips.org/intelligence-hub/procurement/procurement-supply-cycle
  # CIPS includes procurement planning alongside supplier selection; this generic record flow does not define universal onboarding checks.
  # Source: https://www.cips.org/intelligence-hub/procurement/procurement-supply-cycle
  @id-procurement-004 @accepted @actor_buyer @operation_create @evidence_domain_reference @coverage_suggested
  @important
  Scenario: Record a proposed supplier for qualification
    Given a supplier has provided its business identity, including contact details
    When the buyer creates a proposed supplier record
    Then the supplier is available for qualification review, not represented as approved for purchasing

  @actor_buyer @operation_review @evidence_domain_reference @coverage_suggested
  Scenario: Compare supplier responses against a stated requirement
    Given two suppliers have responded to a request for quotation for the same stated requirement
    When the buyer records the evaluation against the published criteria
    Then the evaluation shows each response, its evidence; the resulting recommendation

  # OECD guidance describes risk-based due diligence, not a universal supplier-approval law.
  # Source: https://www.oecd.org/en/topics/sub-issues/due-diligence-guidance-for-responsible-business-conduct.html
  # Source: https://www.oecd.org/en/data/tools/due-diligence-policy-mapping.html
  @actor_buyer @operation_verify @process_compliance @evidence_domain_reference @coverage_partial
  Scenario: Escalate a supplier risk finding
    Given a supplier review identifies an unverified labor-risk allegation in its supply chain
    When the buyer records the allegation for due-diligence review
    Then the finding is identified as unverified with its supporting evidence
    And the planned assessment or response is visible to the responsible reviewer

  # CIPS includes supplier performance management; exact rules for corrective action, exit remain organization-specific.
  # Source: https://www.cips.org/intelligence-hub/procurement/procurement-supply-cycle
  @actor_buyer @operation_update @evidence_domain_reference @coverage_suggested
  Scenario: Record supplier failure against an agreed delivery
    Given a supplier has missed an agreed delivery date; the goods are needed for operations
    When the buyer records the supplier failure
    Then the affected order, operational impact, supplier response, the unresolved recovery decision are visible

  # The review identifies expiry; any purchasing restriction follows the organization's approved policy.
  @actor_buyer @operation_verify @evidence_domain_reference @coverage_unknown
  Scenario: Review expired supplier evidence
    Given a supplier's insurance evidence required by purchasing policy has expired
    When the buyer reviews the supplier record
    Then the record identifies the expired evidence
    And an authorized reviewer owns the policy-based purchasing restriction decision

  # The cited process framework does not define invoice-match rules; this is a candidate control requiring organizational evidence.
  # Source: https://www.cips.org/intelligence-hub/procurement/procurement-supply-cycle
  @actor_buyer @operation_reconcile @process_finance @evidence_domain_reference @coverage_partial
  Scenario: Refer a mismatched supplier invoice for review
    Given purchase order PO-104; the receipt record shows 8 units at 10 currency units each
    And the supplier invoice shows 10 units at 12 currency units each
    When the buyer reviews the invoice against the order, the receipt
    Then the review shows mismatches in quantity, unit price; payment approval is not implied.
