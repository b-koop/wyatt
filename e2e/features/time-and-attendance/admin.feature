@lifecycle_active_work @worker_employee
Feature: Administrator scheduling, attendance, pay preparation
  These scenarios describe generic process candidates, not guaranteed platform behavior.

  # Capability taxonomy only; it does not establish a product workflow. [APQC Cross-Industry PCF](https://www.apqc.org/resource-library/resource-listing/apqc-process-classification-framework-pcf-cross-industry-pdf-13)
  @important
  @actor_people_ops @process_workforce_planning @operation_create @platform_generic @coverage_suggested @id-timekeeping-003 @accepted
  Scenario: Publish an approved schedule
    Given a schedule has been reviewed for its effective dates, including assigned workers
    When an administrator publishes the schedule
    Then affected workers can access the published shifts with their effective dates
    # Schedule approvers, conflict handling, worker notifications: all remain organization-specific questions.

  # Schedule conflict handling is an unverified process proposal. [APQC Cross-Industry PCF](https://www.apqc.org/resource-library/resource-listing/apqc-process-classification-framework-pcf-cross-industry-pdf-13)
  @actor_people_ops @process_workforce_planning @operation_review @platform_generic @coverage_unknown
  Scenario: Review conflicting schedule assignments
    Given a worker has overlapping shifts or a schedule that conflicts with approved time away
    When an administrator reviews the schedule conflict
    Then the conflicting assignments are identifiable before the schedule is finalized
    # Conflict detection, priority rules, resolution authority remain unknown; no universal rule is asserted.

  @actor_approver @process_approval @process_timekeeping @operation_approve @platform_generic @coverage_suggested
  Scenario: Approve a submitted time record
    Given an employee has submitted worked hours for review
    When an authorized approver records a decision
    Then the employee can see whether the record was approved or returned for correction
    # Federal recordkeeping rules do not require this approval workflow. [U.S. DOL Fact Sheet 21](https://www.dol.gov/agencies/whd/fact-sheets/21-flsa-recordkeeping)

  @actor_approver @process_approval @process_timekeeping @operation_review @platform_generic @coverage_partial @id-timekeeping-005 @accepted
  Scenario: Review a pending time correction
    Given an employee has requested a correction to a submitted time record
    When an authorized approver reviews the pending correction
    Then the approver can see the submitted shift, proposed values, employee reason, and request history
    # Review exposes the request; approval and decline are separate decisions.

  @actor_approver @process_approval @process_timekeeping @operation_approve @platform_generic @coverage_partial @id-timekeeping-006 @accepted
  Scenario: Approve a pending time correction
    Given an employee has requested a correction to a submitted time record
    When an authorized approver approves the pending correction
    Then the employee can see the approved replacement values and original shift in correction history
    # Approval records the correction decision; payroll processing remains separate.

  @actor_approver @process_approval @process_timekeeping @operation_reject @platform_generic @coverage_partial @id-timekeeping-007 @accepted
  Scenario: Decline a pending time correction
    Given an employee has requested a correction to a submitted time record
    When an authorized approver declines the pending correction with a reason
    Then the employee can see the declined status and reviewer reason in history while the submitted shift remains unchanged
    # Decline records the supplied decision; no appeal or downstream payroll policy is inferred.

  @draft @gap-identified
  Scenario Outline: Deny a decision on the approver's own correction
    Given an employee has requested a correction to their own submitted time record
    And the employee otherwise has authority to decide this correction
    And another authorized approver can review the request
    When the employee attempts to <decision> their correction
    Then the employee sees that their decision was denied because they requested the correction
    And the employee can still see the correction is pending review
    And the correction remains pending for the other authorized approver
    And the submitted shift remains unchanged
    And no approval or decline appears in the correction history

    Examples:
      | decision                   |
      | approve                    |
      | decline with a reason      |

  # This generic correction proposal is not a legal requirement. [U.S. DOL Fact Sheet 21](https://www.dol.gov/agencies/whd/fact-sheets/21-flsa-recordkeeping)
  @actor_approver @process_approval @process_timekeeping @operation_reject @platform_generic @coverage_suggested
  Scenario: Decline an incorrect time record
    Given an approver finds an error in a submitted time record
    When the approver declines the record, stating the issue
    Then the worker can see the decision, including the next correction step
    # Employer policy governs correction routes, appeal routes; product evidence is also required.

  # Delegation or escalation raises product, organization questions. [APQC Cross-Industry PCF](https://www.apqc.org/resource-library/resource-listing/apqc-process-classification-framework-pcf-cross-industry-pdf-13)
  @actor_people_ops @process_approval @process_timekeeping @operation_review @platform_generic @coverage_unknown
  Scenario: Route work when the assigned approver is unavailable
    Given a time record requires approval; its assigned approver is unavailable
    When an administrator reviews the pending approval
    Then the administrator can identify the pending item, including its configured reassignment or escalation route
    # A replacement approver, escalation deadline, authorization remain unknown; confirm them for each organization.

  @actor_people_ops @process_timekeeping @operation_reconcile @platform_generic @coverage_suggested @id-timekeeping-008 @accepted
  Scenario: Document a missing clock-out issue with a correction action
    Given an administrator is reviewing a published shift with no completed time record
    When the administrator records the missing clock-out issue with an explanation and selects correction as the next action
    Then the issue note identifies the worker and shift, preserves the explanation and selected action, and leaves the published shift unchanged

  @actor_people_ops @process_timekeeping @operation_reconcile @platform_generic @coverage_suggested @id-timekeeping-009 @accepted
  Scenario: Document a manually identified duplicate-punch pair for review
    Given an administrator is reviewing two time records they have identified as a duplicate-punch pair
    When the administrator records a duplicate-punch note for both records with an explanation and selects review as the next action
    Then the note identifies both records and their worker, preserves the explanation and selected action, and leaves both submitted records unchanged

  @actor_people_ops @process_timekeeping @operation_reconcile @platform_generic @coverage_suggested @id-timekeeping-010 @accepted
  Scenario Outline: Document a time-record exception note without changing source records
    Given an administrator is reviewing a <exception> case
    When the administrator records the exception note with an explanation and selects <action> as the next action
    Then the note identifies the affected worker and relevant records, preserves the explanation and selected action, and leaves source records unchanged
    # Accurate records matter for covered U.S. FLSA workers; law does not prescribe exception handling. [U.S. DOL Fact Sheet 21](https://www.dol.gov/agencies/whd/fact-sheets/21-flsa-recordkeeping)

    Examples:
      | exception                   | action     |
      | late submitted hours        | correction |
      | shift differs from schedule | review     |
      | missing time record         | correction |

  @actor_approver @process_approval @process_leave @operation_approve @platform_generic @coverage_suggested
  Scenario: Decide a leave request
    Given a leave request is awaiting an authorized decision
    When an authorized approver approves or declines the request
    Then the worker can see the decision, including relevant dates
    # Leave entitlements, notice rules are specific to jurisdiction, policy. [CIPD annual leave guidance](https://www.cipd.org/en/knowledge/guides/annual-leave/)

  @actor_payroll @process_payroll @process_timekeeping @operation_reconcile @platform_payroll @coverage_unknown
  Scenario: Reconcile approved time before payroll
    Given approved time records are prepared for a pay period
    When payroll staff compare the prepared pay inputs with the approved records
    Then each difference is resolved or documented before payroll is finalized
    # Do not assume automatic transfer, payroll inclusion, or a universal cutoff. U.S. overtime for covered non-exempt employees is generally based on each fixed workweek, not averaged across weeks. [DOL Fact Sheet 23](https://www.dol.gov/agencies/whd/fact-sheets/23-flsa-overtime-pay)
