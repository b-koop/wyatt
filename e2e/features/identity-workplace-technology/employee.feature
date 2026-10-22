@lifecycle_onboarding @worker_employee @platform_generic
Feature: Employee identity plus workplace technology
  Employees need role-appropriate access plus equipment for their work.
  These scenarios describe candidate workflows, not universal product behavior.

  @actor_worker @process_access @operation_create @evidence_standard @coverage_suggested
  # Source: NIST SP 800-53 Rev. 5 AC-2 plus AC-6 https://csrc.nist.gov/CSRC/media/Projects/risk-management/800-53%20Downloads/800-53r5/SP_800-53_v5_1-derived-OSCAL.pdf
  @important
  Scenario: Request least-privilege access for a new role
    Given an employee has an approved start date
    And the employee has an assigned role
    When the employee requests access needed for that role
    Then each requested access item has a stated work purpose
    And each requested access item has an approval status
    And access outside the approved role remains unavailable

  @actor_worker @process_equipment @operation_receive @evidence_standard @coverage_suggested
  # Source: NIST SP 800-53 Rev. 5 CM-8 https://csrc.nist.gov/CSRC/media/Projects/risk-management/800-53%20Downloads/800-53r5/SP_800-53_v5_1-derived-OSCAL.pdf
  Scenario: Confirm custody of assigned equipment
    Given an equipment item is assigned to the employee
    When the employee confirms receipt
    Then the assignment records the employee plus the item
    And the assignment records the custody date

  @lifecycle_change @actor_worker @process_access @operation_update @evidence_standard @coverage_suggested
  # Source: NIST SP 800-53 Rev. 5 AC-2 plus AC-6 https://csrc.nist.gov/CSRC/media/Projects/risk-management/800-53%20Downloads/800-53r5/SP_800-53_v5_1-derived-OSCAL.pdf
  Scenario: Request access after a role or location change
    Given an employee has an approved role or work-location change
    When the employee requests access for the changed work
    Then the request is reviewed against the new work purpose
    And access no longer needed is identified for removal

  @lifecycle_active_work @actor_worker @process_equipment @operation_notify @evidence_standard @coverage_suggested
  # Source: NIST SP 800-53 Rev. 5 IR-6 https://csrc.nist.gov/CSRC/media/Projects/risk-management/800-53%20Downloads/800-53r5/SP_800-53_v5_1-derived-OSCAL.pdf
  Scenario: Report lost equipment
    Given the employee is assigned an organizational device
    When the employee reports that the device is lost
    Then a support owner is visible to the employee
    And the incident status is visible to the employee
    And the organization can assess exposed access
    And the organization can assess exposed information

  @actor_worker @process_access @operation_review @evidence_standard @coverage_suggested
  # Source: NIST SP 800-53 Rev. 5 AC-6(7) https://csrc.nist.gov/CSRC/media/Projects/risk-management/800-53%20Downloads/800-53r5/SP_800-53_v5_1-derived-OSCAL.pdf
  Scenario: Challenge access that blocks assigned work
    Given an employee cannot perform an assigned task because access is unavailable
    When the employee reports the access conflict
    Then the request is routed for review without granting unapproved access
    And the employee can see the review status

  @actor_worker @process_equipment @operation_receive @evidence_standard @coverage_suggested
  # Source: NIST SP 800-53 Rev. 5 CM-8 https://csrc.nist.gov/CSRC/media/Projects/risk-management/800-53%20Downloads/800-53r5/SP_800-53_v5_1-derived-OSCAL.pdf
  Scenario: Return equipment when work ends
    Given the employee has an equipment item in their custody
    When the employee returns the item
    Then the return status is recorded
    And the item's resulting custody status is recorded
