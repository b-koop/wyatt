@platform_erp @process_supply_chain @process_inventory
Feature: Receive goods; update stock

  # Candidate receiving workflow; CIPS covers delivery, performance management. Recordkeeping details depend on accounting policy, jurisdiction.
  # Source: https://www.cips.org/intelligence-hub/procurement/procurement-supply-cycle
  # Source: https://www.ifrs.org/issued-standards/list-of-standards/ias-2-inventories/
  @actor_warehouse @operation_receive @evidence_domain_reference @coverage_suggested
  @important
  Scenario: Record a complete delivery
    Given purchase order PO-104 specifies 12 safety glasses
    And the receiver is authorized to update local stock under the inventory policy
    When the receiver records delivery of all 12 glasses in acceptable condition
    Then the receipt is linked to PO-104 and recorded stock quantity increases by 12
    And receipt does not imply invoice approval or payment

  # OSHA guidance is U.S.-specific; use local occupational safety requirements, site procedures elsewhere.
  # Source: https://www.osha.gov/warehousing/hazards-solutions
  @actor_warehouse @operation_receive @jurisdiction_us @evidence_government_guidance @coverage_partial
  Scenario: Stop an unsafe delivery unloading condition
    Given a delivery truck is at a dock; the trailer can move while staff unload
    When the receiver identifies the unsafe condition before unloading
    Then unloading does not proceed until the hazard is controlled under the site safety procedure

  # Source: https://www.ifrs.org/issued-standards/list-of-standards/ias-2-inventories/
  @actor_warehouse @operation_receive @evidence_standard @coverage_suggested
  Scenario: Record a partial delivery
    Given purchase order PO-104 specifies 12 safety glasses
    When the receiver records that only 8 glasses arrived
    Then the receipt records 8 accepted units; 4 units remain outstanding against PO-104

  @actor_warehouse @operation_reconcile @evidence_domain_reference @coverage_suggested
  Scenario: Record damaged goods separately from accepted stock
    Given 12 safety glasses arrive; 2 are visibly damaged
    When the receiver records the delivery condition
    Then 10 accepted units, 2 disputed units are recorded separately for follow-up

  # IAS 2 covers inventory cost, write-downs, losses; it does not prescribe a universal physical count workflow.
  # Source: https://www.ifrs.org/issued-standards/list-of-standards/ias-2-inventories/
  @actor_warehouse @operation_reconcile @evidence_standard @coverage_partial
  Scenario: Report a stock count discrepancy
    Given the count shows 41 units while the recorded stock balance is 45
    When the receiver submits the count discrepancy
    Then the difference of 4 units is available for investigation; no cause is assumed
