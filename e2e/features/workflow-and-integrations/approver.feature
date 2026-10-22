@lifecycle_active_work @worker_unknown @platform_generic
Feature: Review routed work, then decide
  Describe generic decision or approval candidates; confirm local policy plus decision authority.

  @important
  @actor_approver @process_workflow @process_approval @operation_review @coverage_suggested @evidence_domain_reference
  Scenario: Review a complete request within assigned authority
    # APQC supplies a customizable process taxonomy, not a universal approval chain. [APQC Cross-Industry PCF](https://www.apqc.org/resource-library/resource-listing/apqc-process-classification-framework-pcf-cross-industry-pdf-13)
    Given an approver has an assigned request with enough information to assess it
    When the approver records a decision under the organization's policy
    Then the requester can see the decision, along with any permitted next steps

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
