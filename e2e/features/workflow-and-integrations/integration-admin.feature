@lifecycle_active_work @worker_unknown @platform_generic
Feature: Exchange authorized business records
  Describe generic cross-system exchange candidates; transport behavior needs product evidence.

  @important
  @actor_it_admin @process_workflow @process_access @operation_transfer @coverage_partial @evidence_standard
  Scenario: Transfer an approved record under an active permission
    # NIST access controls support controlled access plus traceability; RFC 9110 defines HTTP method semantics, not delivery guarantees. [NIST SP 800-53 Rev. 5](https://csrc.nist.gov/pubs/sp/800/53/r5/upd1/final); [RFC 9110](https://www.rfc-editor.org/rfc/rfc9110.html)
    Given a record is approved for transfer, with current authorization from the receiving party
    When the integration administrator sends the approved record
    Then the transfer result is visible to the responsible teams
    And the result does not expose more record information than those teams are authorized to see

  @actor_it_admin @process_workflow @operation_reconcile @coverage_suggested @evidence_standard
  Scenario: Investigate a transfer without acknowledgement
    # HTTP semantics do not define whether a remote business process accepted or committed a record; acknowledgement rules remain a product question for partners. [RFC 9110](https://www.rfc-editor.org/rfc/rfc9110.html)
    Given a sent record has no acknowledgement by the agreed review point
    When the integration administrator reviews outstanding transfers
    Then the record is visible as unresolved rather than confirmed complete
    And the responsible team can identify the next recovery action

  @actor_it_admin @process_workflow @operation_reconcile @coverage_partial @evidence_standard
  Scenario: Resolve a duplicate or late transfer without silently duplicating work
    # HTTP defines idempotent method semantics, but does not require business-level de-duplication for every transfer. [RFC 9110, Section 9.2.2](https://www.rfc-editor.org/rfc/rfc9110.html#section-9.2.2)
    Given a transfer may have been received already or arrives after its business deadline
    When the integration administrator reconciles it with the receiving team
    Then the existing receipt or the late-arrival decision is visible
    And the record is not presented as a confirmed new business action without reconciliation

  @actor_it_admin @process_workflow @operation_reconcile @coverage_suggested @evidence_standard
  Scenario: Correct a mismatch in field format or business meaning
    # W3C Data on the Web Best Practices recommends documentation of data quality, including vocabularies; it does not define either party's business mapping. [W3C Data on the Web Best Practices](https://www.w3.org/TR/dwbp/)
    Given the receiving team reports that a transferred value has an unsupported format or a different business meaning
    When the integration administrator reviews the disputed record with both business owners
    Then the record remains visibly unresolved until an authorized correction or mapping decision is recorded
    And the original value remains available to authorized reviewers; the agreed disposition remains available to them as well

  @actor_it_admin @process_workflow @process_access @operation_transfer @coverage_partial @evidence_standard
  Scenario: Stop a transfer after permission is revoked
    # GDPR requires appropriate security measures within its scope; it does not prescribe a specific revocation propagation time. [GDPR, Articles 5, 32](https://eur-lex.europa.eu/eli/reg/2016/679/oj); [NIST SP 800-53 Rev. 5](https://csrc.nist.gov/pubs/sp/800/53/r5/upd1/final)
    Given the permission for a record transfer has been revoked before the transfer is authorized
    When the integration administrator reviews the pending transfer
    Then the record is not sent under the revoked permission
    And the responsible team can see the transfer block, with the access reviewer identified

  @actor_it_admin @process_workflow @operation_reconcile @coverage_suggested @evidence_standard
  Scenario: Recover a partially completed exchange
    # RFC 9110 does not establish atomicity or retry policy for multi-step business exchanges; recovery must follow confirmed business rules. [RFC 9110](https://www.rfc-editor.org/rfc/rfc9110.html)
    Given some records in a transfer group have acknowledgements while others have failed
    When the integration administrator reconciles the group
    Then acknowledged records are distinguishable from failed records
    And only records approved for recovery are available for a further transfer

  @actor_it_admin @process_workflow @operation_reconcile @coverage_suggested @evidence_standard
  Scenario: Review a failed transfer in the exception queue
    # HTTP does not prescribe a business exception queue or its ownership. [RFC 9110](https://www.rfc-editor.org/rfc/rfc9110.html)
    Given a transfer fails, requiring human review
    When the integration administrator reviews unresolved exchange work
    Then the failed record is distinguishable from completed transfers
    And its owner, along with the next review action, is visible

  @actor_it_admin @process_workflow @operation_reconcile @coverage_partial @evidence_standard
  Scenario: Retry only after confirming the prior outcome
    # HTTP method idempotency does not guarantee safe business retries. [RFC 9110, Section 9.2.2](https://www.rfc-editor.org/rfc/rfc9110.html#section-9.2.2)
    Given a transfer outcome is uncertain, creating a risk of duplicate work if the action is repeated
    When the integration administrator checks the receiver's record before authorizing a retry
    Then the administrator can distinguish an already completed action from an unreceived record
    And a retry is available only when policy permits it, after the outcome is confirmed

  @actor_it_admin @process_workflow @operation_review @coverage_suggested @evidence_standard
  Scenario: Identify unresolved exchanges during routine monitoring
    # No cited standard establishes a universal monitoring interval or service level for this workflow. [NIST SP 800-53 Rev. 5](https://csrc.nist.gov/pubs/sp/800/53/r5/upd1/final)
    Given exchanges are pending acknowledgement or exception review
    When the integration administrator reviews exchange status
    Then overdue exchanges are distinguishable from unresolved exchanges; completed exchanges have a separate status
    And the responsible owner can be identified
