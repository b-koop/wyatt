@lifecycle_onboarding @worker_unknown @platform_generic
Feature: Administer identity plus workplace technology
  Administrators coordinate authorized access, security response, plus asset custody.
  The organization defines operational timing; these scenarios do not impose universal deadlines.

  @actor_it_admin @process_access @operation_provision @evidence_standard @coverage_suggested
  # Source: NIST SP 800-53 Rev. 5 AC-2 plus AC-6 https://csrc.nist.gov/CSRC/media/Projects/risk-management/800-53%20Downloads/800-53r5/SP_800-53_v5_1-derived-OSCAL.pdf
  @important
  Scenario: Provision approved access for a joiner
    Given an employee or contractor has an authorized start
    And an access request is approved
    When the administrator provisions the request
    Then only approved access is made available
    And the provisioning result or failure is recorded for the requester

  @actor_it_admin @process_access @operation_review @evidence_standard @coverage_suggested
  # Source: NIST SP 800-53 Rev. 5 AC-2 plus AC-6 https://csrc.nist.gov/CSRC/media/Projects/risk-management/800-53%20Downloads/800-53r5/SP_800-53_v5_1-derived-OSCAL.pdf
  Scenario: Resolve failed provisioning
    Given an approved access request could not be provisioned
    When the administrator reviews the failure
    Then the request remains visibly unresolved until access is confirmed or denied
    And the requester can see the status
    And the requester can see the responsible owner

  @lifecycle_change @actor_it_admin @process_access @operation_review @evidence_standard @coverage_suggested
  # Source: NIST SP 800-53 Rev. 5 AC-2 plus AC-6 https://csrc.nist.gov/CSRC/media/Projects/risk-management/800-53%20Downloads/800-53r5/SP_800-53_v5_1-derived-OSCAL.pdf
  Scenario: Reconcile access after a mover event
    Given an employee or contractor has an approved role or location change
    When the administrator reviews the changed access needs
    Then newly authorized access is distinguished from existing access
    And access no longer needed is removed or tracked for removal

  @lifecycle_offboarding @actor_it_admin @process_access @operation_terminate @evidence_standard @coverage_suggested
  # Source: NIST SP 800-53 Rev. 5 AC-2 plus PS-4; notification plus disabling periods are organization-defined https://csrc.nist.gov/CSRC/media/Projects/risk-management/800-53%20Downloads/800-53r5/SP_800-53_v5_1-derived-OSCAL.pdf
  Scenario: Remove access when a worker leaves
    Given an employee or contractor separation is effective
    When the administrator receives the separation event
    Then the account removal status is recorded
    And the credential removal status is recorded
    And delayed removal is visible with its owner
    And the reason for delayed removal is visible

  @lifecycle_active_work @actor_it_admin @process_access @operation_review @evidence_standard @coverage_suggested
  # Source: NIST SP 800-53 Rev. 5 AC-2(2), AC-6(7) https://csrc.nist.gov/CSRC/media/Projects/risk-management/800-53%20Downloads/800-53r5/SP_800-53_v5_1-derived-OSCAL.pdf
  Scenario: Review access that conflicts with a worker's current role
    Given an access review finds permissions that do not match the worker's current duties
    When the administrator records the review decision
    Then unnecessary permissions are removed or assigned a tracked remediation
    And required access remains subject to authorization

  @lifecycle_active_work @actor_it_admin @process_access @operation_update @evidence_standard @coverage_suggested
  # Source: NIST SP 800-53 Rev. 5 AC-2(2) shared-account authenticator changes https://csrc.nist.gov/CSRC/media/Projects/risk-management/800-53%20Downloads/800-53r5/SP_800-53_v5_1-derived-OSCAL.pdf
  Scenario: Respond when a person leaves a shared-account group
    Given a worker leaves a group that can use a shared account
    When the administrator updates the group's access
    Then the departed worker's individual access is removed
    And the shared authenticator is changed when required by the account procedure

  @lifecycle_active_work @actor_it_admin @process_equipment @operation_update @evidence_standard @coverage_suggested
  # Source: NIST SP 800-53 Rev. 5 IR-6 https://csrc.nist.gov/CSRC/media/Projects/risk-management/800-53%20Downloads/800-53r5/SP_800-53_v5_1-derived-OSCAL.pdf
  Scenario: Assess a lost workplace device
    Given a worker reports a lost organizational device
    When the administrator assesses the incident
    Then the incident record identifies affected equipment
    And the record identifies access relevant to response
    And the worker can see the incident status

  @lifecycle_offboarding @actor_it_admin @process_equipment @operation_receive @evidence_standard @coverage_suggested
  # Source: NIST SP 800-53 Rev. 5 CM-8 https://csrc.nist.gov/CSRC/media/Projects/risk-management/800-53%20Downloads/800-53r5/SP_800-53_v5_1-derived-OSCAL.pdf
  Scenario: Record equipment returned at separation
    Given a separating worker has assigned equipment
    When the administrator receives the returned equipment
    Then the asset inventory reflects its new custody
    And the asset inventory reflects its disposition status

  @lifecycle_offboarding @actor_it_admin @process_access @operation_update @evidence_standard @coverage_suggested
  # Source: NIST SP 800-53 Rev. 5 AC-2 plus CM-8 https://csrc.nist.gov/CSRC/media/Projects/risk-management/800-53%20Downloads/800-53r5/SP_800-53_v5_1-derived-OSCAL.pdf
  Scenario: Review software access at separation
    Given a separating worker has access to organizational software
    When the administrator reviews the worker's software assignments
    Then access no longer needed is removed or tracked for removal
    And the software inventory reflects the assignment change
