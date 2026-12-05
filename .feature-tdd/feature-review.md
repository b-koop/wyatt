# Vette Report

## Executive summary

**Real-auth lane approved. Repository-wide gate open.** AUTH-012, AUTH-013, AUTH-014, AUTH-017, and AUTH-022 passed two consecutive complete runs with two workers and retries disabled. The repository-wide service baseline remains red. An approved auth lane does not satisfy the repository-wide gate.

## Scope investigated

The five `@auth-integration` scenarios, their Gherkin selectors and fixture state, the development OAuth boundary, real session and workspace checks, and Mailpit delivery. Service regressions found during the baseline were reviewed against their Gherkin criteria. The review used `nivoset/skills` `vette` at revision `77790f3bb6eb384feaaef059bc1ef3c4a5e6e8e2`, including its plan-risk, permissions, integration, and test-weakness checks.

## Plan recommendations

Run BDD generation after changing step dependencies or tags. A generated test can carry a stale fixture binding even when its Gherkin title still matches. Re-run the full selected lane with retries disabled and record each scenario outcome. Treat any `Needs implementation` result, Playwright skip, environment failure, or missing evidence as a separate open item.

Keep the reusable local account for AUTH-022. AUTH-014 and AUTH-017 require fresh users with different contact-email prerequisites. AUTH-022 starts with no session and checks the verified session after the real login. The dedicated account endpoint checks the configured origin and rejects calls outside enabled development mode.

## Commands run

- `pnpm exec bddgen test` and two `pnpm exec playwright test --project=auth-integration --retries=0 --workers=2` runs. The [expanded auth record](runs/2026-12-04-auth-expanded.md) contains the latest five-scenario results. The [initial record](runs/2026-12-04-auth.md) contains the runtime settings.
- `pnpm exec playwright test --project=ui --retries=0` passed all five presentation tests on the same server.
- `pnpm exec playwright test --project=service --retries=0` generated a baseline of 335 tests. It recorded 61 passes and 274 failures during initial triage. The baseline predates the final test setup and should not be used as a final regression count.
- A final service gate run with `--max-failures=1` stopped on the first `Needs implementation` failure. The other 334 scenarios were outside that rerun's results.
- The 65 service scenarios without recognized placeholders passed twice with one worker and no retries, in 25.1 s and 17.8 s. The service project now uses one worker because its fixtures share a work queue.
- `pnpm -r --if-present test`, `pnpm api:check`, and the Next.js production build in the Node container passed.

## Findings by priority

### High · Confirmed · Pending repository-wide implementation

222 of 335 generated service scenarios reference at least one step that throws `Needs implementation`. The count fell from 270 to 269 with [Track required learning](runs/2026-12-04-required-learning.md), then to 268 with [Maintain qualification evidence](runs/2026-12-04-qualification-evidence.md) to 267 with [Approve a complete purchase request](runs/2026-12-04-purchase-approval.md), to 266 with [Return a request with insufficient evidence](runs/2026-12-04-purchase-clarification.md), to 265 with [Reject a purchase outside the approver's authority](runs/2026-12-04-purchase-authority.md), to 264 with [Approve a submitted time record](runs/2026-12-04-worked-shift-review.md), to 263 with [Decline an incorrect time record](runs/2026-12-04-time-record-correction-route.md), and to 262 with [Submit an invoice for contracted work](runs/2026-12-04-contractor-invoice.md), and to 261 with [Respond to an invoice returned for correction](runs/2026-12-04-contractor-invoice-correction.md), and to 260 with [Check a rejected invoice payment](runs/2026-12-04-contractor-invoice-payment.md), and to 259 with [Review a rejected reimbursement payment](runs/2026-12-04-reimbursement-payment.md), and to 258 with [Review an approved supplier invoice before posting it](runs/2026-12-04-supplier-invoice-accounting.md), and to 257 with [Reconcile a payment with accounting records](runs/2026-12-05-payment-reconciliation.md), and to 256 with [Correct a posted accounting entry](runs/2026-12-05-accounting-correction.md), and to 255 with [Prepare a financial report](runs/2026-12-05-financial-report.md), and to 254 with [Record work asset acquisition alongside custody](runs/2026-12-05-work-asset-acquisition.md), and to 253 with [Refer a mismatched supplier invoice for review](runs/2026-12-05-supplier-invoice-mismatch.md), and to 252 with [Record a complete delivery](runs/2026-12-05-complete-delivery.md), and to 251 with [Record a partial delivery](runs/2026-12-05-partial-delivery.md), and to 250 with [Record damaged goods separately from accepted stock](runs/2026-12-05-damaged-receipt.md), and to 249 with [Report a stock count discrepancy](runs/2026-12-05-stock-count-discrepancy.md), and to 248 with [Stop an unsafe delivery unloading condition](runs/2026-12-05-unsafe-unloading.md), and to 247 with [Compare supplier responses against a stated requirement](runs/2026-12-05-supplier-response-comparison.md), and to 246 with [Escalate a supplier risk finding](runs/2026-12-05-supplier-risk-finding.md), and to 245 with [Record supplier failure against an agreed delivery](runs/2026-12-05-supplier-delivery-failure.md), and to 244 with [Review expired supplier evidence](runs/2026-12-05-supplier-evidence-expiry.md), and to 243 with [Confirm an order with its delivery date](runs/2026-12-05-supplier-order-confirmation.md), and to 242 with [Notify the buyer of a late delivery](runs/2026-12-05-supplier-delay.md), and to 241 with [Submit an invoice for delivered goods](runs/2026-12-05-supplier-delivered-invoice.md), and to 240 with [Review conflicting schedule assignments](runs/2026-12-05-schedule-conflicts.md), and to 239 with [Route work when the assigned approver is unavailable](runs/2026-12-05-unavailable-approver.md), and to 238 with [Request time away](runs/2026-12-05-time-away-request.md), and to 237 with [Decide a leave request](runs/2026-12-05-leave-decision.md), and to 236 with [Review a denied time-away request](runs/2026-12-05-denied-time-away.md), and to 235 with [Check dates marked as public holidays](runs/2026-12-05-public-holiday-calendar.md), and to 234 with [Review a shift near a time-zone change](runs/2026-12-05-timezone-shift-review.md), and to 233 with [Reconcile approved time before payroll](runs/2026-12-05-payroll-time-reconciliation.md), and to 232 with [Submit a request with the information needed for a decision](runs/2026-12-05-workflow-request-intake.md), and to 231 with [Track a request awaiting a decision](runs/2026-12-05-workflow-request-status.md), and to 230 with [Return a request that lacks decision-critical information](runs/2026-12-05-workflow-return-for-information.md), and to 229 with [See a privacy-safe explanation when access is limited](runs/2026-12-05-workflow-limited-access.md), and to 228 with [Do not disclose restricted request information](runs/2026-12-05-workflow-approver-revocation.md), and to 227 with [Transfer an approved record under an active permission](runs/2026-12-05-workflow-approved-transfer.md), and to 226 with [Investigate a transfer without acknowledgement](runs/2026-12-05-workflow-transfer-unacknowledged.md), and to 225 with [Resolve a duplicate or late transfer without silently duplicating work](runs/2026-12-05-workflow-transfer-duplicate.md), and to 224 with [Correct a mismatch in field format or business meaning](runs/2026-12-05-workflow-transfer-mismatch.md), and to 223 with [Stop a transfer after permission is revoked](runs/2026-12-05-workflow-transfer-revoked.md), and to 222 with [Recover a partially completed exchange](runs/2026-12-05-workflow-transfer-group-recovery.md). The count came from matching generated scenario steps to the placeholder definitions in `e2e/steps/service/needs-implementation.steps.ts`. Generation can succeed because the definitions exist, while the intended behavior remains unverified. The service baseline proves the broad gate still has failing tests. The accepted recruiting scenarios RECRUITING-006 and RECRUITING-008 are among those placeholders. The jurisdiction, decision authority, notice timing, and privacy decisions required for those flows are documented in [the recruiting research notes](../e2e/features/recruiting/rejection-and-adverse-action-notes.md#decisions-still-needed-before-implementation). The owner for those decisions is the product owner. Re-enter the gate after implementing the approved behavior and obtaining consecutive complete green runs.

### Medium · Confirmed · Resolved in the selected lane

AUTH-022 previously had no integration selection, and its generic unsigned-user step installed `/api/auth/*` mocks. Its new precondition checks the real session endpoint and its outcome checks the account email and verification flag in the resulting session. The evidence contains two first-attempt passes. AUTH-014 now checks the workspace-host session belongs to the exact OAuth account. AUTH-017 checks the exact account and contact address recorded after verification.

### Medium · Confirmed · Runtime dependency

On the native Cloud executor SWC rejected its cache ancestry and the login route returned HTTP 500. The test-owned container successfully hosted the same application with loopback-only ingress. A normal local or CI runner needs working wildcard loopback resolution and a trusted SWC cache location. The historical November auth run also reported provider timeouts. The December reruns supply current runtime evidence for the supported local-provider path.

## Testing gaps

The auth evidence covers development OAuth and Mailpit. GitHub, Discord, and an external email provider remain outside this lane. Deferred auth scenarios are outside the selected execution ledger. Repository-wide all-test repeatability remains open.

## Product or copy mismatches

The contractor invitation service assertions used an obsolete `/login` path and fixed HTTPS fixture domain. The test now validates the generated workspace origin, continuation route, and both original and replacement invite tokens. No production product copy changed.

## Needs external research

Use the product decisions already listed in the recruiting research notes to specify the two accepted recruiting flows. Review draft and reference-only feature scenarios before treating their source notes as implementation decisions.

## Follow-up recommendation

Keep the five verified auth scenarios selected as a suite. Leave the overall goal open until the service backlog has executable acceptance behavior and the full test and review gates pass.
