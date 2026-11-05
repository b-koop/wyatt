@lifecycle_active_work @worker_unknown @platform_generic
Feature: Approve employee profile corrections
  An employee correction changes the profile only when its configured approval policy reaches a final decision.

  @important
  @actor_employee @actor_approver @process_workflow @process_approval @operation_approve @evidence_domain_reference
  Scenario: A correction is applied when one member of a nested approval policy approves
    Given an employee has submitted an occupation correction under an all-of policy using a reusable one-of group with two approvers
    When the first approver in the one-of group approves with reason "The supporting record confirms the occupation."
    Then the employee sees the correction approved, with occupation "Human Resources Consultant" and that reason
    And remaining approvers cannot decide the completed correction

  @actor_employee @actor_approver @process_workflow @process_approval @operation_reject @evidence_domain_reference
  Scenario: A correction remains unchanged when every approver in a one-of group rejects
    Given an employee has submitted an occupation correction under an all-of policy using a reusable one-of group with two approvers
    When every member of the one-of group rejects with their reasons
    Then the employee sees the correction declined with every rejection reason
    And the employee's occupation remains "Human Resources Specialist"

  @actor_approver @process_access @process_approval @operation_approve @coverage_partial @evidence_standard
  Scenario: Do not disclose restricted request information
    # NIST provides security control guidance through families covering access controls, as well as audit controls; it does not define a particular product workflow. [NIST SP 800-53 Rev. 5](https://csrc.nist.gov/pubs/sp/800/53/r5/upd1/final)
    Given an approver's permission to view sensitive request information has been revoked
    When the approver attempts to review that information
    Then the information is not shown
    And the approver can see that access is unavailable, plus how to seek authorized review

  @actor_approver @process_workflow @process_approval @operation_review @coverage_suggested @evidence_domain_reference
  Scenario: Return a request that lacks decision-critical information
    # Whether a request may be returned, rejected, or held is an organization policy choice; APQC does not establish the rule. [APQC Cross-Industry PCF](https://www.apqc.org/resource-library/resource-listing/apqc-process-classification-framework-pcf-cross-industry-pdf-13)
    Given an approver finds that a request lacks information needed for a decision
    When the approver asks for the missing information
    Then the requester can see what information is needed; no final decision has been recorded
