@lifecycle_active_work @worker_unknown
Feature: Finance review, payment, accounting, plus reporting
  Expense-claim decisions use an explicitly configured organization workflow policy; no default approval chain is assumed. Payment and accounting policies remain separate.

  @actor_approver @process_finance @operation_approve @platform_generic @coverage_complete
  Scenario Outline: Review an expense claim before deciding
    # APQC classifies financial resources plus procure-to-pay work, but does not prescribe an approval chain. [APQC Cross-Industry PCF](https://www.apqc.org/resource-library/resource-listing/apqc-process-classification-framework-pcf-cross-industry-pdf-13)
    Given an authorized approver has a submitted claim with its supporting evidence
    When the approver <decision> the claim with the reason "<reason>"
    Then the claimant can see the "<status>" decision with reason "<reason>" in the claim history

    Examples:
      | decision | status   | reason                                      |
      | approves | approved | The expense is within the approved budget. |
      | rejects  | rejected | The receipt does not support this expense. |

  @draft @gap-identified
  Scenario Outline: Decide a corrected claim using its revised evidence
    Given an organization has a workflow policy configured for expense claims
    And a reviewer returned an employee's claim with a reason
    And the employee resubmitted the same claim with a corrected purpose and receipt evidence
    When an authorized reviewer other than the claimant reviews the revised evidence and <decision> that revision with a reason
    Then the employee sees the claim as <status> with the decision reason
    And the same claim's history shows the original submission, return reason, revision, and decision in order
    And the original amount, transaction date, and currency are preserved

    Examples:
      | decision | status   |
      | approves | approved |
      | rejects  | rejected |

  @draft @gap-identified
  Scenario: Reject a decision based on the version before correction
    Given an authorized reviewer has the earlier version of a returned expense claim open
    And the employee has resubmitted a revision of that claim under the configured workflow policy
    When the reviewer attempts to decide the claim from the earlier version
    Then Wyatt asks the reviewer to review the current revision before deciding
    And the revised claim stays pending review
    And no decision or decision reason is added to the claim history

  @actor_approver @process_approval @operation_review @platform_generic @coverage_partial
  Scenario: Prevent a claimant from approving their own expense claim
    # Separation-of-duties requirements depend on the organization plus its applicable control framework; no universal approver rule is asserted. [GAO Green Book](https://www.gao.gov/greenbook)
    Given the claimant is assigned as an approver for their own claim alongside an authorized reviewer
    When the claimant attempts to approve their claim
    Then the attempt is denied and the claim remains pending for the authorized reviewer

  @actor_payroll @process_finance @operation_pay @platform_generic @coverage_partial
  Scenario: Review a rejected reimbursement payment
    # Payment rejection handling plus retry authority depend on bank arrangements alongside organizational policy. [APQC Cross-Industry PCF](https://www.apqc.org/resource-library/resource-listing/apqc-process-classification-framework-pcf-cross-industry-pdf-13)
    Given an approved reimbursement has a rejected payment result
    When finance reviews the payment exception
    Then the payment status plus reason are visible; the reimbursement is not shown as successfully paid

  @actor_payroll @process_finance @operation_invoice @platform_generic @coverage_suggested
  Scenario: Review an approved supplier invoice before posting it
    # Invoice review, payment, plus accounting are process categories; this source does not prescribe software behavior. [APQC Cross-Industry PCF](https://www.apqc.org/resource-library/resource-listing/apqc-process-classification-framework-pcf-cross-industry-pdf-13)
    Given an invoice has passed the organization's required review
    When an authorized finance user records its accounting treatment
    Then the invoice status alongside the resulting accounting record can be reviewed

  @actor_payroll @process_finance @operation_reconcile @platform_generic @coverage_suggested
  Scenario: Reconcile a payment with accounting records
    # IAS 1 covers presentation of financial statements, not a prescribed reconciliation workflow. [IAS 1](https://www.ifrs.org/issued-standards/list-of-standards/ias-1-presentation-of-financial-statements/)
    Given payment activity alongside accounting records exists for a reporting period
    When an authorized finance user reconciles the records
    Then unmatched items plus reconciliation results are visible for follow-up

  @actor_payroll @process_finance @operation_amend @platform_generic @coverage_partial
  Scenario: Correct a posted accounting entry
    # Correction methods depend on accounting policy plus reporting context; no universal correction method is asserted.
    Given a posted accounting entry is found to be incorrect
    When an authorized finance user records a correction under the applicable accounting policy
    Then the original entry, correction, reason, alongside approval history remain reviewable

  @actor_payroll @process_finance @operation_export @platform_generic @coverage_partial
  Scenario: Prepare a financial report
    # IAS 1 provides financial statement presentation requirements within IFRS scope, not a report-generation feature claim. [IAS 1](https://www.ifrs.org/issued-standards/list-of-standards/ias-1-presentation-of-financial-statements/)
    Given an authorized finance user selects a reporting period alongside a reporting currency
    When the user prepares a financial report
    Then the report shows its period, currency basis, plus source records available to that user

  @actor_buyer @process_equipment @operation_assign @platform_generic @coverage_partial
  Scenario: Record work asset acquisition alongside custody
    # IAS 16 addresses accounting for property, plant, plus equipment; custody workflows are organizational choices. [IAS 16](https://www.ifrs.org/issued-standards/list-of-standards/ias-16-property-plant-and-equipment/)
    Given an organization acquires an asset for work use
    When an authorized user records its acquisition with the assigned custodian
    Then the asset's accounting classification alongside its custody record can be reviewed
