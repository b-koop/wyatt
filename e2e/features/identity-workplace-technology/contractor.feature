@lifecycle_onboarding @worker_contractor @platform_generic
Feature: Contractor identity plus workplace technology
  Contractors need only the access plus equipment authorized for their engagement.
  These scenarios describe candidate workflows, not universal product behavior.

  @actor_contractor @process_access @operation_create @evidence_standard @coverage_suggested
  # Source: NIST SP 800-53 Rev. 5 AC-2 plus AC-6 https://csrc.nist.gov/CSRC/media/Projects/risk-management/800-53%20Downloads/800-53r5/SP_800-53_v5_1-derived-OSCAL.pdf
  @important
  Scenario: Request access for an approved engagement
    Given a contractor has an approved engagement
    And the engagement has an end date
    When the contractor requests access for the agreed work
    Then the request shows its work purpose
    And the request shows its approval status
    And access remains limited to approved work

  @actor_contractor @process_equipment @operation_receive @evidence_standard @coverage_suggested
  # Source: NIST SP 800-53 Rev. 5 CM-8 https://csrc.nist.gov/CSRC/media/Projects/risk-management/800-53%20Downloads/800-53r5/SP_800-53_v5_1-derived-OSCAL.pdf
  Scenario: Confirm receipt of assigned equipment
    Given equipment is assigned for the contractor's engagement
    When the contractor confirms receipt
    Then the assignment records the item
    And the assignment records the contractor's custody

  @lifecycle_change @actor_contractor @process_access @operation_review @evidence_standard @coverage_suggested
  # Source: NIST SP 800-53 Rev. 5 AC-2 plus AC-6 https://csrc.nist.gov/CSRC/media/Projects/risk-management/800-53%20Downloads/800-53r5/SP_800-53_v5_1-derived-OSCAL.pdf
  Scenario: Review access after an engagement change
    Given the contractor's role, location, or end date changes
    When the change is submitted for review
    Then current access is compared with the revised work purpose
    And any access that no longer has an approved purpose is identified

  @lifecycle_active_work @actor_contractor @process_equipment @operation_notify @evidence_standard @coverage_suggested
  # Source: NIST SP 800-53 Rev. 5 IR-6 https://csrc.nist.gov/CSRC/media/Projects/risk-management/800-53%20Downloads/800-53r5/SP_800-53_v5_1-derived-OSCAL.pdf
  Scenario: Report lost assigned equipment
    Given an organizational device is assigned to the contractor
    When the contractor reports that the device is lost
    Then the incident status is visible
    And the support owner is visible
    And the organization can assess exposed access
    And the organization can assess exposed information

  @lifecycle_offboarding @actor_contractor @process_access @operation_terminate @evidence_standard @coverage_suggested
  # Source: NIST SP 800-53 Rev. 5 AC-2 plus PS-4; the organization defines the time period https://csrc.nist.gov/CSRC/media/Projects/risk-management/800-53%20Downloads/800-53r5/SP_800-53_v5_1-derived-OSCAL.pdf
  Scenario: End contractor access at the agreed end of engagement
    Given the engagement end date has taken effect
    When the access owner processes the end event
    Then the status of all contractor access is visible for removal
    And any delayed removal has an owner
    And the reason is visible
    And the unresolved status is visible

  @lifecycle_offboarding @actor_contractor @process_equipment @operation_receive @evidence_standard @coverage_suggested
  # Source: NIST SP 800-53 Rev. 5 CM-8 https://csrc.nist.gov/CSRC/media/Projects/risk-management/800-53%20Downloads/800-53r5/SP_800-53_v5_1-derived-OSCAL.pdf
  Scenario: Return equipment at engagement end
    Given the contractor holds assigned organizational equipment
    When the contractor returns the equipment
    Then the return status is recorded
    And the resulting custody status is recorded
