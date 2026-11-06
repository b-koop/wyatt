# GitHub issue draft: line-by-line ATDD for contractor onboarding

**Draft only; no GitHub issues have been created.** Target remote is `b-koop/wyatt`; the connected GitHub integration and local CLI currently cannot access it.

## Execution model

- One issue per distinct full Gherkin step line. Repeated identical lines share one issue that lists every scenario occurrence; acceptance verifies every listed context. This is 75 step issues from 80 tagged line occurrences.
- One final-verification issue per full scenario. These 13 scenario issues are the completion gates for their line issues; each verifies the original complete scenario and the quality of its step definitions.
- ATDD-000 is a prerequisite harness issue, because the current BDD runner cannot pass a scenario prefix when later steps are undefined.
- Given lines deliver setup through reusable builders/fixtures; When/Then/And lines deliver only the behavior stated by that line.
- Issues are ordered by scenario journey and prerequisite chain. The next issue cannot start until a separate follow-up agent accepts the current checkpoint and posts an evidence-bearing handoff.
- After all lines in a scenario are accepted, its full-scenario issue runs the canonical scenario end to end and audits the step definitions.

## Suggested attack order

1. ATDD-000: incremental checkpoint harness.
2. ONBOARDING-001: contracting business identity.
3. ONBOARDING-003: create, deliver, track, and resend invitation.
4. AUTH-001/002/003/012: login, provider callback, account creation.
5. Resolve the AUTH-018 overlap with invitation-only scope; then AUTH-020/021: verified-email match, redeem, or deny/retry.
6. ONBOARDING-002: start contractor record and show agreed tasks.
7. AUTH-004/005/007: cancellation, provider/callback failure, organization-host mismatch.
8. Complete the 13 full-scenario verification issues; each must pass every canonical step and the step-definition quality gate.

## ATDD-000 — Run and verify a Gherkin scenario through one target step

**Type:** prerequisite task, not a Gherkin-line issue.  
**Goal:** Execute a canonical scenario through one exact step while later steps are still unfinished.

**Acceptance criteria**
- A checkpoint runs all setup and steps through one named target line and asserts that line.
- Repeated lines are verified in every linked scenario context.
- Domain checkpoints use the service project and builders/commands; UI checkpoints use the browser project.
- Each checkpoint records scenario ID, target step, source location, and run evidence.
- Once a scenario’s last line is accepted, its original full scenario passes.
- The canonical feature remains the source of truth; no production rule is duplicated in checkpoint data.

**Dependencies/code references:** None. Follow [ADR 0006](../adr/0006-testing-strategy.md), [Playwright config](../../playwright.config.ts), [fixtures](../../e2e/support/fixtures.ts), and AGENTS.md. Current BDD behavior runs/skips whole scenarios, not prefixes.

**Handoff:** Implementing agent supplies the checkpoint command and sample run. A different agent verifies the checkpoint and comments `Accepted — ATDD-001 is ready` with evidence, or `Changes requested` with the failure. Only then may ATDD-001 start.

## Ordered step issues

### ATDD-001 — ONBOARDING-001: Given a U.S. business has created a Wyatt workspace

**Source:** [`e2e/features/onboarding/contractor.feature:11`](../../e2e/features/onboarding/contractor.feature#L11)  
**Labels:** none proposed (repository labels unavailable)  
**Milestone:** none  
**Assignee:** unassigned  
**Prerequisites:** ATDD-000

**Exact Gherkin line**

> `Given a U.S. business has created a Wyatt workspace`

**Every scenario that uses this line**

- **ONBOARDING-001 — Confirm the contracting business before contractor onboarding proceeds**, step 1: [`e2e/features/onboarding/contractor.feature:11`](../../e2e/features/onboarding/contractor.feature#L11)

**Agent task**

Make only this exact Gherkin line executable and satisfy the behavior or setup it expresses. For a Given, provide reusable scenario setup through builders/fixtures. For a When/Then/And, implement the smallest behavior that makes the line true. Do not implement later lines under this issue. Keep the linked full scenario context and follow Wyatt architecture rules.

**Acceptance**

- Given all earlier lines in each linked scenario are accepted, when the checkpoint runs through `Given a U.S. business has created a Wyatt workspace`, then this line passes in every listed scenario context.
- The checkpoint evidence names the scenario IDs, target line, and command/run.
- All previously accepted checkpoints remain green.
- If this is the final line of a linked scenario, the original full scenario passes.

**Follow-up agent acceptance and handoff**

A different agent independently runs every linked checkpoint and reviews that the implementation matches this one line and preserves prior accepted behavior. The reviewer posts either `Accepted — <next issue ID> is ready` with evidence, or `Changes requested` with specific failures. The implementing agent does not self-accept. The next issue must not start until the follow-up agent accepts this issue.

**Depends on:** `ATDD-000`

---

### ATDD-002 — ONBOARDING-001: And the organization is pre-approved to sign up U.S. contractors

**Source:** [`e2e/features/onboarding/contractor.feature:12`](../../e2e/features/onboarding/contractor.feature#L12)  
**Labels:** none proposed (repository labels unavailable)  
**Milestone:** none  
**Assignee:** unassigned  
**Prerequisites:** ATDD-001

**Exact Gherkin line**

> `And the organization is pre-approved to sign up U.S. contractors`

**Every scenario that uses this line**

- **ONBOARDING-001 — Confirm the contracting business before contractor onboarding proceeds**, step 2: [`e2e/features/onboarding/contractor.feature:12`](../../e2e/features/onboarding/contractor.feature#L12)

**Agent task**

Make only this exact Gherkin line executable and satisfy the behavior or setup it expresses. For a Given, provide reusable scenario setup through builders/fixtures. For a When/Then/And, implement the smallest behavior that makes the line true. Do not implement later lines under this issue. Keep the linked full scenario context and follow Wyatt architecture rules.

**Acceptance**

- Given all earlier lines in each linked scenario are accepted, when the checkpoint runs through `And the organization is pre-approved to sign up U.S. contractors`, then this line passes in every listed scenario context.
- The checkpoint evidence names the scenario IDs, target line, and command/run.
- All previously accepted checkpoints remain green.
- If this is the final line of a linked scenario, the original full scenario passes.

**Follow-up agent acceptance and handoff**

A different agent independently runs every linked checkpoint and reviews that the implementation matches this one line and preserves prior accepted behavior. The reviewer posts either `Accepted — <next issue ID> is ready` with evidence, or `Changes requested` with specific failures. The implementing agent does not self-accept. The next issue must not start until the follow-up agent accepts this issue.

**Depends on:** `ATDD-001`

---

### ATDD-003 — ONBOARDING-001: When an authorized organization administrator prepares contractor onboarding

**Source:** [`e2e/features/onboarding/contractor.feature:13`](../../e2e/features/onboarding/contractor.feature#L13)  
**Labels:** none proposed (repository labels unavailable)  
**Milestone:** none  
**Assignee:** unassigned  
**Prerequisites:** ATDD-002

**Exact Gherkin line**

> `When an authorized organization administrator prepares contractor onboarding`

**Every scenario that uses this line**

- **ONBOARDING-001 — Confirm the contracting business before contractor onboarding proceeds**, step 3: [`e2e/features/onboarding/contractor.feature:13`](../../e2e/features/onboarding/contractor.feature#L13)

**Agent task**

Make only this exact Gherkin line executable and satisfy the behavior or setup it expresses. For a Given, provide reusable scenario setup through builders/fixtures. For a When/Then/And, implement the smallest behavior that makes the line true. Do not implement later lines under this issue. Keep the linked full scenario context and follow Wyatt architecture rules.

**Acceptance**

- Given all earlier lines in each linked scenario are accepted, when the checkpoint runs through `When an authorized organization administrator prepares contractor onboarding`, then this line passes in every listed scenario context.
- The checkpoint evidence names the scenario IDs, target line, and command/run.
- All previously accepted checkpoints remain green.
- If this is the final line of a linked scenario, the original full scenario passes.

**Follow-up agent acceptance and handoff**

A different agent independently runs every linked checkpoint and reviews that the implementation matches this one line and preserves prior accepted behavior. The reviewer posts either `Accepted — <next issue ID> is ready` with evidence, or `Changes requested` with specific failures. The implementing agent does not self-accept. The next issue must not start until the follow-up agent accepts this issue.

**Depends on:** `ATDD-002`

---

### ATDD-004 — ONBOARDING-001: Then Wyatt asks the administrator to confirm the contracting business's legal name and address

**Source:** [`e2e/features/onboarding/contractor.feature:14`](../../e2e/features/onboarding/contractor.feature#L14)  
**Labels:** none proposed (repository labels unavailable)  
**Milestone:** none  
**Assignee:** unassigned  
**Prerequisites:** ATDD-003

**Exact Gherkin line**

> `Then Wyatt asks the administrator to confirm the contracting business's legal name and address`

**Every scenario that uses this line**

- **ONBOARDING-001 — Confirm the contracting business before contractor onboarding proceeds**, step 4: [`e2e/features/onboarding/contractor.feature:14`](../../e2e/features/onboarding/contractor.feature#L14)

**Agent task**

Make only this exact Gherkin line executable and satisfy the behavior or setup it expresses. For a Given, provide reusable scenario setup through builders/fixtures. For a When/Then/And, implement the smallest behavior that makes the line true. Do not implement later lines under this issue. Keep the linked full scenario context and follow Wyatt architecture rules.

**Acceptance**

- Given all earlier lines in each linked scenario are accepted, when the checkpoint runs through `Then Wyatt asks the administrator to confirm the contracting business's legal name and address`, then this line passes in every listed scenario context.
- The checkpoint evidence names the scenario IDs, target line, and command/run.
- All previously accepted checkpoints remain green.
- If this is the final line of a linked scenario, the original full scenario passes.

**Follow-up agent acceptance and handoff**

A different agent independently runs every linked checkpoint and reviews that the implementation matches this one line and preserves prior accepted behavior. The reviewer posts either `Accepted — <next issue ID> is ready` with evidence, or `Changes requested` with specific failures. The implementing agent does not self-accept. The next issue must not start until the follow-up agent accepts this issue.

**Depends on:** `ATDD-003`

---

### ATDD-005 — ONBOARDING-001: And Wyatt lets the administrator use the workspace name as the legal name when it is correct

**Source:** [`e2e/features/onboarding/contractor.feature:15`](../../e2e/features/onboarding/contractor.feature#L15)  
**Labels:** none proposed (repository labels unavailable)  
**Milestone:** none  
**Assignee:** unassigned  
**Prerequisites:** ATDD-004

**Exact Gherkin line**

> `And Wyatt lets the administrator use the workspace name as the legal name when it is correct`

**Every scenario that uses this line**

- **ONBOARDING-001 — Confirm the contracting business before contractor onboarding proceeds**, step 5: [`e2e/features/onboarding/contractor.feature:15`](../../e2e/features/onboarding/contractor.feature#L15)

**Agent task**

Make only this exact Gherkin line executable and satisfy the behavior or setup it expresses. For a Given, provide reusable scenario setup through builders/fixtures. For a When/Then/And, implement the smallest behavior that makes the line true. Do not implement later lines under this issue. Keep the linked full scenario context and follow Wyatt architecture rules.

**Acceptance**

- Given all earlier lines in each linked scenario are accepted, when the checkpoint runs through `And Wyatt lets the administrator use the workspace name as the legal name when it is correct`, then this line passes in every listed scenario context.
- The checkpoint evidence names the scenario IDs, target line, and command/run.
- All previously accepted checkpoints remain green.
- If this is the final line of a linked scenario, the original full scenario passes.

**Follow-up agent acceptance and handoff**

A different agent independently runs every linked checkpoint and reviews that the implementation matches this one line and preserves prior accepted behavior. The reviewer posts either `Accepted — <next issue ID> is ready` with evidence, or `Changes requested` with specific failures. The implementing agent does not self-accept. The next issue must not start until the follow-up agent accepts this issue.

**Depends on:** `ATDD-004`

---

### ATDD-006 — ONBOARDING-001: And Wyatt does not require an EIN, formation documents, or payment details unless an enabled service requires them

**Source:** [`e2e/features/onboarding/contractor.feature:16`](../../e2e/features/onboarding/contractor.feature#L16)  
**Labels:** none proposed (repository labels unavailable)  
**Milestone:** none  
**Assignee:** unassigned  
**Prerequisites:** ATDD-005

**Exact Gherkin line**

> `And Wyatt does not require an EIN, formation documents, or payment details unless an enabled service requires them`

**Every scenario that uses this line**

- **ONBOARDING-001 — Confirm the contracting business before contractor onboarding proceeds**, step 6: [`e2e/features/onboarding/contractor.feature:16`](../../e2e/features/onboarding/contractor.feature#L16)

**Agent task**

Make only this exact Gherkin line executable and satisfy the behavior or setup it expresses. For a Given, provide reusable scenario setup through builders/fixtures. For a When/Then/And, implement the smallest behavior that makes the line true. Do not implement later lines under this issue. Keep the linked full scenario context and follow Wyatt architecture rules.

**Acceptance**

- Given all earlier lines in each linked scenario are accepted, when the checkpoint runs through `And Wyatt does not require an EIN, formation documents, or payment details unless an enabled service requires them`, then this line passes in every listed scenario context.
- The checkpoint evidence names the scenario IDs, target line, and command/run.
- All previously accepted checkpoints remain green.
- If this is the final line of a linked scenario, the original full scenario passes.

**Follow-up agent acceptance and handoff**

A different agent independently runs every linked checkpoint and reviews that the implementation matches this one line and preserves prior accepted behavior. The reviewer posts either `Accepted — <next issue ID> is ready` with evidence, or `Changes requested` with specific failures. The implementing agent does not self-accept. The next issue must not start until the follow-up agent accepts this issue.

**Depends on:** `ATDD-005`

---

### ATDD-007 — ONBOARDING-001: And Wyatt explains why any additional sensitive information is needed

**Source:** [`e2e/features/onboarding/contractor.feature:17`](../../e2e/features/onboarding/contractor.feature#L17)  
**Labels:** none proposed (repository labels unavailable)  
**Milestone:** none  
**Assignee:** unassigned  
**Prerequisites:** ATDD-006

**Exact Gherkin line**

> `And Wyatt explains why any additional sensitive information is needed`

**Every scenario that uses this line**

- **ONBOARDING-001 — Confirm the contracting business before contractor onboarding proceeds**, step 7: [`e2e/features/onboarding/contractor.feature:17`](../../e2e/features/onboarding/contractor.feature#L17)

**Agent task**

Make only this exact Gherkin line executable and satisfy the behavior or setup it expresses. For a Given, provide reusable scenario setup through builders/fixtures. For a When/Then/And, implement the smallest behavior that makes the line true. Do not implement later lines under this issue. Keep the linked full scenario context and follow Wyatt architecture rules.

**Acceptance**

- Given all earlier lines in each linked scenario are accepted, when the checkpoint runs through `And Wyatt explains why any additional sensitive information is needed`, then this line passes in every listed scenario context.
- The checkpoint evidence names the scenario IDs, target line, and command/run.
- All previously accepted checkpoints remain green.
- If this is the final line of a linked scenario, the original full scenario passes.

**Follow-up agent acceptance and handoff**

A different agent independently runs every linked checkpoint and reviews that the implementation matches this one line and preserves prior accepted behavior. The reviewer posts either `Accepted — <next issue ID> is ready` with evidence, or `Changes requested` with specific failures. The implementing agent does not self-accept. The next issue must not start until the follow-up agent accepts this issue.

**Depends on:** `ATDD-006`

---

### ATDD-008 — ONBOARDING-003: Given the organization is pre-approved to sign up U.S. contractors

**Source:** [`e2e/features/onboarding/contractor.feature:21`](../../e2e/features/onboarding/contractor.feature#L21)  
**Labels:** none proposed (repository labels unavailable)  
**Milestone:** none  
**Assignee:** unassigned  
**Prerequisites:** ATDD-000

**Exact Gherkin line**

> `Given the organization is pre-approved to sign up U.S. contractors`

**Every scenario that uses this line**

- **ONBOARDING-003 — Invite a contractor to begin onboarding**, step 1: [`e2e/features/onboarding/contractor.feature:21`](../../e2e/features/onboarding/contractor.feature#L21)
- **ONBOARDING-002 — Start United States contractor onboarding for a pre-approved organization**, step 1: [`e2e/features/onboarding/contractor.feature:34`](../../e2e/features/onboarding/contractor.feature#L34)

**Agent task**

Make only this exact Gherkin line executable and satisfy the behavior or setup it expresses. For a Given, provide reusable scenario setup through builders/fixtures. For a When/Then/And, implement the smallest behavior that makes the line true. Do not implement later lines under this issue. Keep the linked full scenario context and follow Wyatt architecture rules.

**Acceptance**

- Given all earlier lines in each linked scenario are accepted, when the checkpoint runs through `Given the organization is pre-approved to sign up U.S. contractors`, then this line passes in every listed scenario context.
- The checkpoint evidence names the scenario IDs, target line, and command/run.
- All previously accepted checkpoints remain green.
- If this is the final line of a linked scenario, the original full scenario passes.

**Follow-up agent acceptance and handoff**

A different agent independently runs every linked checkpoint and reviews that the implementation matches this one line and preserves prior accepted behavior. The reviewer posts either `Accepted — <next issue ID> is ready` with evidence, or `Changes requested` with specific failures. The implementing agent does not self-accept. The next issue must not start until the follow-up agent accepts this issue.

**Depends on:** `ATDD-000`

---

### ATDD-009 — ONBOARDING-003: And the contracting business identity has been confirmed

**Source:** [`e2e/features/onboarding/contractor.feature:22`](../../e2e/features/onboarding/contractor.feature#L22)  
**Labels:** none proposed (repository labels unavailable)  
**Milestone:** none  
**Assignee:** unassigned  
**Prerequisites:** ATDD-008

**Exact Gherkin line**

> `And the contracting business identity has been confirmed`

**Every scenario that uses this line**

- **ONBOARDING-003 — Invite a contractor to begin onboarding**, step 2: [`e2e/features/onboarding/contractor.feature:22`](../../e2e/features/onboarding/contractor.feature#L22)
- **ONBOARDING-002 — Start United States contractor onboarding for a pre-approved organization**, step 2: [`e2e/features/onboarding/contractor.feature:35`](../../e2e/features/onboarding/contractor.feature#L35)

**Agent task**

Make only this exact Gherkin line executable and satisfy the behavior or setup it expresses. For a Given, provide reusable scenario setup through builders/fixtures. For a When/Then/And, implement the smallest behavior that makes the line true. Do not implement later lines under this issue. Keep the linked full scenario context and follow Wyatt architecture rules.

**Acceptance**

- Given all earlier lines in each linked scenario are accepted, when the checkpoint runs through `And the contracting business identity has been confirmed`, then this line passes in every listed scenario context.
- The checkpoint evidence names the scenario IDs, target line, and command/run.
- All previously accepted checkpoints remain green.
- If this is the final line of a linked scenario, the original full scenario passes.

**Follow-up agent acceptance and handoff**

A different agent independently runs every linked checkpoint and reviews that the implementation matches this one line and preserves prior accepted behavior. The reviewer posts either `Accepted — <next issue ID> is ready` with evidence, or `Changes requested` with specific failures. The implementing agent does not self-accept. The next issue must not start until the follow-up agent accepts this issue.

**Depends on:** `ATDD-008`

---

### ATDD-010 — ONBOARDING-003: And an authorized administrator has the contractor's name and email address

**Source:** [`e2e/features/onboarding/contractor.feature:23`](../../e2e/features/onboarding/contractor.feature#L23)  
**Labels:** none proposed (repository labels unavailable)  
**Milestone:** none  
**Assignee:** unassigned  
**Prerequisites:** ATDD-009

**Exact Gherkin line**

> `And an authorized administrator has the contractor's name and email address`

**Every scenario that uses this line**

- **ONBOARDING-003 — Invite a contractor to begin onboarding**, step 3: [`e2e/features/onboarding/contractor.feature:23`](../../e2e/features/onboarding/contractor.feature#L23)

**Agent task**

Make only this exact Gherkin line executable and satisfy the behavior or setup it expresses. For a Given, provide reusable scenario setup through builders/fixtures. For a When/Then/And, implement the smallest behavior that makes the line true. Do not implement later lines under this issue. Keep the linked full scenario context and follow Wyatt architecture rules.

**Acceptance**

- Given all earlier lines in each linked scenario are accepted, when the checkpoint runs through `And an authorized administrator has the contractor's name and email address`, then this line passes in every listed scenario context.
- The checkpoint evidence names the scenario IDs, target line, and command/run.
- All previously accepted checkpoints remain green.
- If this is the final line of a linked scenario, the original full scenario passes.

**Follow-up agent acceptance and handoff**

A different agent independently runs every linked checkpoint and reviews that the implementation matches this one line and preserves prior accepted behavior. The reviewer posts either `Accepted — <next issue ID> is ready` with evidence, or `Changes requested` with specific failures. The implementing agent does not self-accept. The next issue must not start until the follow-up agent accepts this issue.

**Depends on:** `ATDD-009`

---

### ATDD-011 — ONBOARDING-003: When the administrator sends the contractor an onboarding invitation

**Source:** [`e2e/features/onboarding/contractor.feature:24`](../../e2e/features/onboarding/contractor.feature#L24)  
**Labels:** none proposed (repository labels unavailable)  
**Milestone:** none  
**Assignee:** unassigned  
**Prerequisites:** ATDD-010

**Exact Gherkin line**

> `When the administrator sends the contractor an onboarding invitation`

**Every scenario that uses this line**

- **ONBOARDING-003 — Invite a contractor to begin onboarding**, step 4: [`e2e/features/onboarding/contractor.feature:24`](../../e2e/features/onboarding/contractor.feature#L24)

**Agent task**

Make only this exact Gherkin line executable and satisfy the behavior or setup it expresses. For a Given, provide reusable scenario setup through builders/fixtures. For a When/Then/And, implement the smallest behavior that makes the line true. Do not implement later lines under this issue. Keep the linked full scenario context and follow Wyatt architecture rules.

**Acceptance**

- Given all earlier lines in each linked scenario are accepted, when the checkpoint runs through `When the administrator sends the contractor an onboarding invitation`, then this line passes in every listed scenario context.
- The checkpoint evidence names the scenario IDs, target line, and command/run.
- All previously accepted checkpoints remain green.
- If this is the final line of a linked scenario, the original full scenario passes.

**Follow-up agent acceptance and handoff**

A different agent independently runs every linked checkpoint and reviews that the implementation matches this one line and preserves prior accepted behavior. The reviewer posts either `Accepted — <next issue ID> is ready` with evidence, or `Changes requested` with specific failures. The implementing agent does not self-accept. The next issue must not start until the follow-up agent accepts this issue.

**Depends on:** `ATDD-010`

---

### ATDD-012 — ONBOARDING-003: Then Wyatt emails the contractor a link to begin onboarding for the named business

**Source:** [`e2e/features/onboarding/contractor.feature:25`](../../e2e/features/onboarding/contractor.feature#L25)  
**Labels:** none proposed (repository labels unavailable)  
**Milestone:** none  
**Assignee:** unassigned  
**Prerequisites:** ATDD-011

**Exact Gherkin line**

> `Then Wyatt emails the contractor a link to begin onboarding for the named business`

**Every scenario that uses this line**

- **ONBOARDING-003 — Invite a contractor to begin onboarding**, step 5: [`e2e/features/onboarding/contractor.feature:25`](../../e2e/features/onboarding/contractor.feature#L25)

**Agent task**

Make only this exact Gherkin line executable and satisfy the behavior or setup it expresses. For a Given, provide reusable scenario setup through builders/fixtures. For a When/Then/And, implement the smallest behavior that makes the line true. Do not implement later lines under this issue. Keep the linked full scenario context and follow Wyatt architecture rules.

**Acceptance**

- Given all earlier lines in each linked scenario are accepted, when the checkpoint runs through `Then Wyatt emails the contractor a link to begin onboarding for the named business`, then this line passes in every listed scenario context.
- The checkpoint evidence names the scenario IDs, target line, and command/run.
- All previously accepted checkpoints remain green.
- If this is the final line of a linked scenario, the original full scenario passes.

**Follow-up agent acceptance and handoff**

A different agent independently runs every linked checkpoint and reviews that the implementation matches this one line and preserves prior accepted behavior. The reviewer posts either `Accepted — <next issue ID> is ready` with evidence, or `Changes requested` with specific failures. The implementing agent does not self-accept. The next issue must not start until the follow-up agent accepts this issue.

**Depends on:** `ATDD-011`

---

### ATDD-013 — ONBOARDING-003: And Wyatt shows the invitation as pending until the contractor enters onboarding

**Source:** [`e2e/features/onboarding/contractor.feature:26`](../../e2e/features/onboarding/contractor.feature#L26)  
**Labels:** none proposed (repository labels unavailable)  
**Milestone:** none  
**Assignee:** unassigned  
**Prerequisites:** ATDD-012

**Exact Gherkin line**

> `And Wyatt shows the invitation as pending until the contractor enters onboarding`

**Every scenario that uses this line**

- **ONBOARDING-003 — Invite a contractor to begin onboarding**, step 6: [`e2e/features/onboarding/contractor.feature:26`](../../e2e/features/onboarding/contractor.feature#L26)

**Agent task**

Make only this exact Gherkin line executable and satisfy the behavior or setup it expresses. For a Given, provide reusable scenario setup through builders/fixtures. For a When/Then/And, implement the smallest behavior that makes the line true. Do not implement later lines under this issue. Keep the linked full scenario context and follow Wyatt architecture rules.

**Acceptance**

- Given all earlier lines in each linked scenario are accepted, when the checkpoint runs through `And Wyatt shows the invitation as pending until the contractor enters onboarding`, then this line passes in every listed scenario context.
- The checkpoint evidence names the scenario IDs, target line, and command/run.
- All previously accepted checkpoints remain green.
- If this is the final line of a linked scenario, the original full scenario passes.

**Follow-up agent acceptance and handoff**

A different agent independently runs every linked checkpoint and reviews that the implementation matches this one line and preserves prior accepted behavior. The reviewer posts either `Accepted — <next issue ID> is ready` with evidence, or `Changes requested` with specific failures. The implementing agent does not self-accept. The next issue must not start until the follow-up agent accepts this issue.

**Depends on:** `ATDD-012`

---

### ATDD-014 — ONBOARDING-003: And the administrator can resend a pending invitation

**Source:** [`e2e/features/onboarding/contractor.feature:27`](../../e2e/features/onboarding/contractor.feature#L27)  
**Labels:** none proposed (repository labels unavailable)  
**Milestone:** none  
**Assignee:** unassigned  
**Prerequisites:** ATDD-013

**Exact Gherkin line**

> `And the administrator can resend a pending invitation`

**Every scenario that uses this line**

- **ONBOARDING-003 — Invite a contractor to begin onboarding**, step 7: [`e2e/features/onboarding/contractor.feature:27`](../../e2e/features/onboarding/contractor.feature#L27)

**Agent task**

Make only this exact Gherkin line executable and satisfy the behavior or setup it expresses. For a Given, provide reusable scenario setup through builders/fixtures. For a When/Then/And, implement the smallest behavior that makes the line true. Do not implement later lines under this issue. Keep the linked full scenario context and follow Wyatt architecture rules.

**Acceptance**

- Given all earlier lines in each linked scenario are accepted, when the checkpoint runs through `And the administrator can resend a pending invitation`, then this line passes in every listed scenario context.
- The checkpoint evidence names the scenario IDs, target line, and command/run.
- All previously accepted checkpoints remain green.
- If this is the final line of a linked scenario, the original full scenario passes.

**Follow-up agent acceptance and handoff**

A different agent independently runs every linked checkpoint and reviews that the implementation matches this one line and preserves prior accepted behavior. The reviewer posts either `Accepted — <next issue ID> is ready` with evidence, or `Changes requested` with specific failures. The implementing agent does not self-accept. The next issue must not start until the follow-up agent accepts this issue.

**Depends on:** `ATDD-013`

---

### ATDD-015 — ONBOARDING-003: And the contractor can use the invitation to sign in or create an account before continuing

**Source:** [`e2e/features/onboarding/contractor.feature:28`](../../e2e/features/onboarding/contractor.feature#L28)  
**Labels:** none proposed (repository labels unavailable)  
**Milestone:** none  
**Assignee:** unassigned  
**Prerequisites:** ATDD-014

**Exact Gherkin line**

> `And the contractor can use the invitation to sign in or create an account before continuing`

**Every scenario that uses this line**

- **ONBOARDING-003 — Invite a contractor to begin onboarding**, step 8: [`e2e/features/onboarding/contractor.feature:28`](../../e2e/features/onboarding/contractor.feature#L28)

**Agent task**

Make only this exact Gherkin line executable and satisfy the behavior or setup it expresses. For a Given, provide reusable scenario setup through builders/fixtures. For a When/Then/And, implement the smallest behavior that makes the line true. Do not implement later lines under this issue. Keep the linked full scenario context and follow Wyatt architecture rules.

**Acceptance**

- Given all earlier lines in each linked scenario are accepted, when the checkpoint runs through `And the contractor can use the invitation to sign in or create an account before continuing`, then this line passes in every listed scenario context.
- The checkpoint evidence names the scenario IDs, target line, and command/run.
- All previously accepted checkpoints remain green.
- If this is the final line of a linked scenario, the original full scenario passes.

**Follow-up agent acceptance and handoff**

A different agent independently runs every linked checkpoint and reviews that the implementation matches this one line and preserves prior accepted behavior. The reviewer posts either `Accepted — <next issue ID> is ready` with evidence, or `Changes requested` with specific failures. The implementing agent does not self-accept. The next issue must not start until the follow-up agent accepts this issue.

**Depends on:** `ATDD-014`

---

### ATDD-016 — AUTH-001: Given I am not signed in

**Source:** [`e2e/features/login.feature:9`](../../e2e/features/login.feature#L9)  
**Labels:** none proposed (repository labels unavailable)  
**Milestone:** none  
**Assignee:** unassigned  
**Prerequisites:** ATDD-000

**Exact Gherkin line**

> `Given I am not signed in`

**Every scenario that uses this line**

- **AUTH-001 — Open the login route**, step 1: [`e2e/features/login.feature:9`](../../e2e/features/login.feature#L9)

**Agent task**

Make only this exact Gherkin line executable and satisfy the behavior or setup it expresses. For a Given, provide reusable scenario setup through builders/fixtures. For a When/Then/And, implement the smallest behavior that makes the line true. Do not implement later lines under this issue. Keep the linked full scenario context and follow Wyatt architecture rules.

**Acceptance**

- Given all earlier lines in each linked scenario are accepted, when the checkpoint runs through `Given I am not signed in`, then this line passes in every listed scenario context.
- The checkpoint evidence names the scenario IDs, target line, and command/run.
- All previously accepted checkpoints remain green.
- If this is the final line of a linked scenario, the original full scenario passes.

**Follow-up agent acceptance and handoff**

A different agent independently runs every linked checkpoint and reviews that the implementation matches this one line and preserves prior accepted behavior. The reviewer posts either `Accepted — <next issue ID> is ready` with evidence, or `Changes requested` with specific failures. The implementing agent does not self-accept. The next issue must not start until the follow-up agent accepts this issue.

**Depends on:** `ATDD-000`

---

### ATDD-017 — AUTH-001: When I open `/login`

**Source:** [`e2e/features/login.feature:10`](../../e2e/features/login.feature#L10)  
**Labels:** none proposed (repository labels unavailable)  
**Milestone:** none  
**Assignee:** unassigned  
**Prerequisites:** ATDD-016

**Exact Gherkin line**

> `When I open `/login``

**Every scenario that uses this line**

- **AUTH-001 — Open the login route**, step 2: [`e2e/features/login.feature:10`](../../e2e/features/login.feature#L10)

**Agent task**

Make only this exact Gherkin line executable and satisfy the behavior or setup it expresses. For a Given, provide reusable scenario setup through builders/fixtures. For a When/Then/And, implement the smallest behavior that makes the line true. Do not implement later lines under this issue. Keep the linked full scenario context and follow Wyatt architecture rules.

**Acceptance**

- Given all earlier lines in each linked scenario are accepted, when the checkpoint runs through `When I open `/login``, then this line passes in every listed scenario context.
- The checkpoint evidence names the scenario IDs, target line, and command/run.
- All previously accepted checkpoints remain green.
- If this is the final line of a linked scenario, the original full scenario passes.

**Follow-up agent acceptance and handoff**

A different agent independently runs every linked checkpoint and reviews that the implementation matches this one line and preserves prior accepted behavior. The reviewer posts either `Accepted — <next issue ID> is ready` with evidence, or `Changes requested` with specific failures. The implementing agent does not self-accept. The next issue must not start until the follow-up agent accepts this issue.

**Depends on:** `ATDD-016`

---

### ATDD-018 — AUTH-001: Then I see the available sign-in providers

**Source:** [`e2e/features/login.feature:11`](../../e2e/features/login.feature#L11)  
**Labels:** none proposed (repository labels unavailable)  
**Milestone:** none  
**Assignee:** unassigned  
**Prerequisites:** ATDD-017

**Exact Gherkin line**

> `Then I see the available sign-in providers`

**Every scenario that uses this line**

- **AUTH-001 — Open the login route**, step 3: [`e2e/features/login.feature:11`](../../e2e/features/login.feature#L11)

**Agent task**

Make only this exact Gherkin line executable and satisfy the behavior or setup it expresses. For a Given, provide reusable scenario setup through builders/fixtures. For a When/Then/And, implement the smallest behavior that makes the line true. Do not implement later lines under this issue. Keep the linked full scenario context and follow Wyatt architecture rules.

**Acceptance**

- Given all earlier lines in each linked scenario are accepted, when the checkpoint runs through `Then I see the available sign-in providers`, then this line passes in every listed scenario context.
- The checkpoint evidence names the scenario IDs, target line, and command/run.
- All previously accepted checkpoints remain green.
- If this is the final line of a linked scenario, the original full scenario passes.

**Follow-up agent acceptance and handoff**

A different agent independently runs every linked checkpoint and reviews that the implementation matches this one line and preserves prior accepted behavior. The reviewer posts either `Accepted — <next issue ID> is ready` with evidence, or `Changes requested` with specific failures. The implementing agent does not self-accept. The next issue must not start until the follow-up agent accepts this issue.

**Depends on:** `ATDD-017`

---

### ATDD-019 — AUTH-001: And I can choose GitHub or Discord

**Source:** [`e2e/features/login.feature:12`](../../e2e/features/login.feature#L12)  
**Labels:** none proposed (repository labels unavailable)  
**Milestone:** none  
**Assignee:** unassigned  
**Prerequisites:** ATDD-018

**Exact Gherkin line**

> `And I can choose GitHub or Discord`

**Every scenario that uses this line**

- **AUTH-001 — Open the login route**, step 4: [`e2e/features/login.feature:12`](../../e2e/features/login.feature#L12)

**Agent task**

Make only this exact Gherkin line executable and satisfy the behavior or setup it expresses. For a Given, provide reusable scenario setup through builders/fixtures. For a When/Then/And, implement the smallest behavior that makes the line true. Do not implement later lines under this issue. Keep the linked full scenario context and follow Wyatt architecture rules.

**Acceptance**

- Given all earlier lines in each linked scenario are accepted, when the checkpoint runs through `And I can choose GitHub or Discord`, then this line passes in every listed scenario context.
- The checkpoint evidence names the scenario IDs, target line, and command/run.
- All previously accepted checkpoints remain green.
- If this is the final line of a linked scenario, the original full scenario passes.

**Follow-up agent acceptance and handoff**

A different agent independently runs every linked checkpoint and reviews that the implementation matches this one line and preserves prior accepted behavior. The reviewer posts either `Accepted — <next issue ID> is ready` with evidence, or `Changes requested` with specific failures. The implementing agent does not self-accept. The next issue must not start until the follow-up agent accepts this issue.

**Depends on:** `ATDD-018`

---

### ATDD-020 — AUTH-002: Given I am viewing the login route

**Source:** [`e2e/features/login.feature:16`](../../e2e/features/login.feature#L16)  
**Labels:** none proposed (repository labels unavailable)  
**Milestone:** none  
**Assignee:** unassigned  
**Prerequisites:** ATDD-000

**Exact Gherkin line**

> `Given I am viewing the login route`

**Every scenario that uses this line**

- **AUTH-002 — Start sign-in with a configured provider**, step 1: [`e2e/features/login.feature:16`](../../e2e/features/login.feature#L16)

**Agent task**

Make only this exact Gherkin line executable and satisfy the behavior or setup it expresses. For a Given, provide reusable scenario setup through builders/fixtures. For a When/Then/And, implement the smallest behavior that makes the line true. Do not implement later lines under this issue. Keep the linked full scenario context and follow Wyatt architecture rules.

**Acceptance**

- Given all earlier lines in each linked scenario are accepted, when the checkpoint runs through `Given I am viewing the login route`, then this line passes in every listed scenario context.
- The checkpoint evidence names the scenario IDs, target line, and command/run.
- All previously accepted checkpoints remain green.
- If this is the final line of a linked scenario, the original full scenario passes.

**Follow-up agent acceptance and handoff**

A different agent independently runs every linked checkpoint and reviews that the implementation matches this one line and preserves prior accepted behavior. The reviewer posts either `Accepted — <next issue ID> is ready` with evidence, or `Changes requested` with specific failures. The implementing agent does not self-accept. The next issue must not start until the follow-up agent accepts this issue.

**Depends on:** `ATDD-000`

---

### ATDD-021 — AUTH-002: When I choose a configured sign-in provider

**Source:** [`e2e/features/login.feature:17`](../../e2e/features/login.feature#L17)  
**Labels:** none proposed (repository labels unavailable)  
**Milestone:** none  
**Assignee:** unassigned  
**Prerequisites:** ATDD-020

**Exact Gherkin line**

> `When I choose a configured sign-in provider`

**Every scenario that uses this line**

- **AUTH-002 — Start sign-in with a configured provider**, step 2: [`e2e/features/login.feature:17`](../../e2e/features/login.feature#L17)

**Agent task**

Make only this exact Gherkin line executable and satisfy the behavior or setup it expresses. For a Given, provide reusable scenario setup through builders/fixtures. For a When/Then/And, implement the smallest behavior that makes the line true. Do not implement later lines under this issue. Keep the linked full scenario context and follow Wyatt architecture rules.

**Acceptance**

- Given all earlier lines in each linked scenario are accepted, when the checkpoint runs through `When I choose a configured sign-in provider`, then this line passes in every listed scenario context.
- The checkpoint evidence names the scenario IDs, target line, and command/run.
- All previously accepted checkpoints remain green.
- If this is the final line of a linked scenario, the original full scenario passes.

**Follow-up agent acceptance and handoff**

A different agent independently runs every linked checkpoint and reviews that the implementation matches this one line and preserves prior accepted behavior. The reviewer posts either `Accepted — <next issue ID> is ready` with evidence, or `Changes requested` with specific failures. The implementing agent does not self-accept. The next issue must not start until the follow-up agent accepts this issue.

**Depends on:** `ATDD-020`

---

### ATDD-022 — AUTH-002: Then I am redirected to that provider to authenticate

**Source:** [`e2e/features/login.feature:18`](../../e2e/features/login.feature#L18)  
**Labels:** none proposed (repository labels unavailable)  
**Milestone:** none  
**Assignee:** unassigned  
**Prerequisites:** ATDD-021

**Exact Gherkin line**

> `Then I am redirected to that provider to authenticate`

**Every scenario that uses this line**

- **AUTH-002 — Start sign-in with a configured provider**, step 3: [`e2e/features/login.feature:18`](../../e2e/features/login.feature#L18)

**Agent task**

Make only this exact Gherkin line executable and satisfy the behavior or setup it expresses. For a Given, provide reusable scenario setup through builders/fixtures. For a When/Then/And, implement the smallest behavior that makes the line true. Do not implement later lines under this issue. Keep the linked full scenario context and follow Wyatt architecture rules.

**Acceptance**

- Given all earlier lines in each linked scenario are accepted, when the checkpoint runs through `Then I am redirected to that provider to authenticate`, then this line passes in every listed scenario context.
- The checkpoint evidence names the scenario IDs, target line, and command/run.
- All previously accepted checkpoints remain green.
- If this is the final line of a linked scenario, the original full scenario passes.

**Follow-up agent acceptance and handoff**

A different agent independently runs every linked checkpoint and reviews that the implementation matches this one line and preserves prior accepted behavior. The reviewer posts either `Accepted — <next issue ID> is ready` with evidence, or `Changes requested` with specific failures. The implementing agent does not self-accept. The next issue must not start until the follow-up agent accepts this issue.

**Depends on:** `ATDD-021`

---

### ATDD-023 — AUTH-002: And Wyatt does not receive my provider password

**Source:** [`e2e/features/login.feature:19`](../../e2e/features/login.feature#L19)  
**Labels:** none proposed (repository labels unavailable)  
**Milestone:** none  
**Assignee:** unassigned  
**Prerequisites:** ATDD-022

**Exact Gherkin line**

> `And Wyatt does not receive my provider password`

**Every scenario that uses this line**

- **AUTH-002 — Start sign-in with a configured provider**, step 4: [`e2e/features/login.feature:19`](../../e2e/features/login.feature#L19)

**Agent task**

Make only this exact Gherkin line executable and satisfy the behavior or setup it expresses. For a Given, provide reusable scenario setup through builders/fixtures. For a When/Then/And, implement the smallest behavior that makes the line true. Do not implement later lines under this issue. Keep the linked full scenario context and follow Wyatt architecture rules.

**Acceptance**

- Given all earlier lines in each linked scenario are accepted, when the checkpoint runs through `And Wyatt does not receive my provider password`, then this line passes in every listed scenario context.
- The checkpoint evidence names the scenario IDs, target line, and command/run.
- All previously accepted checkpoints remain green.
- If this is the final line of a linked scenario, the original full scenario passes.

**Follow-up agent acceptance and handoff**

A different agent independently runs every linked checkpoint and reviews that the implementation matches this one line and preserves prior accepted behavior. The reviewer posts either `Accepted — <next issue ID> is ready` with evidence, or `Changes requested` with specific failures. The implementing agent does not self-accept. The next issue must not start until the follow-up agent accepts this issue.

**Depends on:** `ATDD-022`

---

### ATDD-024 — AUTH-003: Given I started sign-in with a configured provider

**Source:** [`e2e/features/login.feature:23`](../../e2e/features/login.feature#L23)  
**Labels:** none proposed (repository labels unavailable)  
**Milestone:** none  
**Assignee:** unassigned  
**Prerequisites:** ATDD-000

**Exact Gherkin line**

> `Given I started sign-in with a configured provider`

**Every scenario that uses this line**

- **AUTH-003 — Return from a successful provider sign-in**, step 1: [`e2e/features/login.feature:23`](../../e2e/features/login.feature#L23)
- **AUTH-004 — Provider sign-in is declined or cancelled**, step 1: [`e2e/features/login.feature:31`](../../e2e/features/login.feature#L31)
- **AUTH-005 — Provider sign-in cannot be completed**, step 1: [`e2e/features/login.feature:38`](../../e2e/features/login.feature#L38)

**Agent task**

Make only this exact Gherkin line executable and satisfy the behavior or setup it expresses. For a Given, provide reusable scenario setup through builders/fixtures. For a When/Then/And, implement the smallest behavior that makes the line true. Do not implement later lines under this issue. Keep the linked full scenario context and follow Wyatt architecture rules.

**Acceptance**

- Given all earlier lines in each linked scenario are accepted, when the checkpoint runs through `Given I started sign-in with a configured provider`, then this line passes in every listed scenario context.
- The checkpoint evidence names the scenario IDs, target line, and command/run.
- All previously accepted checkpoints remain green.
- If this is the final line of a linked scenario, the original full scenario passes.

**Follow-up agent acceptance and handoff**

A different agent independently runs every linked checkpoint and reviews that the implementation matches this one line and preserves prior accepted behavior. The reviewer posts either `Accepted — <next issue ID> is ready` with evidence, or `Changes requested` with specific failures. The implementing agent does not self-accept. The next issue must not start until the follow-up agent accepts this issue.

**Depends on:** `ATDD-000`

---

### ATDD-025 — AUTH-003: When the provider confirms my identity and returns me to Wyatt

**Source:** [`e2e/features/login.feature:24`](../../e2e/features/login.feature#L24)  
**Labels:** none proposed (repository labels unavailable)  
**Milestone:** none  
**Assignee:** unassigned  
**Prerequisites:** ATDD-024

**Exact Gherkin line**

> `When the provider confirms my identity and returns me to Wyatt`

**Every scenario that uses this line**

- **AUTH-003 — Return from a successful provider sign-in**, step 2: [`e2e/features/login.feature:24`](../../e2e/features/login.feature#L24)

**Agent task**

Make only this exact Gherkin line executable and satisfy the behavior or setup it expresses. For a Given, provide reusable scenario setup through builders/fixtures. For a When/Then/And, implement the smallest behavior that makes the line true. Do not implement later lines under this issue. Keep the linked full scenario context and follow Wyatt architecture rules.

**Acceptance**

- Given all earlier lines in each linked scenario are accepted, when the checkpoint runs through `When the provider confirms my identity and returns me to Wyatt`, then this line passes in every listed scenario context.
- The checkpoint evidence names the scenario IDs, target line, and command/run.
- All previously accepted checkpoints remain green.
- If this is the final line of a linked scenario, the original full scenario passes.

**Follow-up agent acceptance and handoff**

A different agent independently runs every linked checkpoint and reviews that the implementation matches this one line and preserves prior accepted behavior. The reviewer posts either `Accepted — <next issue ID> is ready` with evidence, or `Changes requested` with specific failures. The implementing agent does not self-accept. The next issue must not start until the follow-up agent accepts this issue.

**Depends on:** `ATDD-024`

---

### ATDD-026 — AUTH-003: Then Wyatt creates or authenticates my provider account

**Source:** [`e2e/features/login.feature:25`](../../e2e/features/login.feature#L25)  
**Labels:** none proposed (repository labels unavailable)  
**Milestone:** none  
**Assignee:** unassigned  
**Prerequisites:** ATDD-025

**Exact Gherkin line**

> `Then Wyatt creates or authenticates my provider account`

**Every scenario that uses this line**

- **AUTH-003 — Return from a successful provider sign-in**, step 3: [`e2e/features/login.feature:25`](../../e2e/features/login.feature#L25)

**Agent task**

Make only this exact Gherkin line executable and satisfy the behavior or setup it expresses. For a Given, provide reusable scenario setup through builders/fixtures. For a When/Then/And, implement the smallest behavior that makes the line true. Do not implement later lines under this issue. Keep the linked full scenario context and follow Wyatt architecture rules.

**Acceptance**

- Given all earlier lines in each linked scenario are accepted, when the checkpoint runs through `Then Wyatt creates or authenticates my provider account`, then this line passes in every listed scenario context.
- The checkpoint evidence names the scenario IDs, target line, and command/run.
- All previously accepted checkpoints remain green.
- If this is the final line of a linked scenario, the original full scenario passes.

**Follow-up agent acceptance and handoff**

A different agent independently runs every linked checkpoint and reviews that the implementation matches this one line and preserves prior accepted behavior. The reviewer posts either `Accepted — <next issue ID> is ready` with evidence, or `Changes requested` with specific failures. The implementing agent does not self-accept. The next issue must not start until the follow-up agent accepts this issue.

**Depends on:** `ATDD-025`

---

### ATDD-027 — AUTH-003: And Wyatt grants organization-scoped access only after matching my account to the organization resolved for this host

**Source:** [`e2e/features/login.feature:26`](../../e2e/features/login.feature#L26)  
**Labels:** none proposed (repository labels unavailable)  
**Milestone:** none  
**Assignee:** unassigned  
**Prerequisites:** ATDD-026

**Exact Gherkin line**

> `And Wyatt grants organization-scoped access only after matching my account to the organization resolved for this host`

**Every scenario that uses this line**

- **AUTH-003 — Return from a successful provider sign-in**, step 4: [`e2e/features/login.feature:26`](../../e2e/features/login.feature#L26)

**Agent task**

Make only this exact Gherkin line executable and satisfy the behavior or setup it expresses. For a Given, provide reusable scenario setup through builders/fixtures. For a When/Then/And, implement the smallest behavior that makes the line true. Do not implement later lines under this issue. Keep the linked full scenario context and follow Wyatt architecture rules.

**Acceptance**

- Given all earlier lines in each linked scenario are accepted, when the checkpoint runs through `And Wyatt grants organization-scoped access only after matching my account to the organization resolved for this host`, then this line passes in every listed scenario context.
- The checkpoint evidence names the scenario IDs, target line, and command/run.
- All previously accepted checkpoints remain green.
- If this is the final line of a linked scenario, the original full scenario passes.

**Follow-up agent acceptance and handoff**

A different agent independently runs every linked checkpoint and reviews that the implementation matches this one line and preserves prior accepted behavior. The reviewer posts either `Accepted — <next issue ID> is ready` with evidence, or `Changes requested` with specific failures. The implementing agent does not self-accept. The next issue must not start until the follow-up agent accepts this issue.

**Depends on:** `ATDD-026`

---

### ATDD-028 — AUTH-003: And I continue to the intended destination or the onboarding step required by my account state

**Source:** [`e2e/features/login.feature:27`](../../e2e/features/login.feature#L27)  
**Labels:** none proposed (repository labels unavailable)  
**Milestone:** none  
**Assignee:** unassigned  
**Prerequisites:** ATDD-027

**Exact Gherkin line**

> `And I continue to the intended destination or the onboarding step required by my account state`

**Every scenario that uses this line**

- **AUTH-003 — Return from a successful provider sign-in**, step 5: [`e2e/features/login.feature:27`](../../e2e/features/login.feature#L27)

**Agent task**

Make only this exact Gherkin line executable and satisfy the behavior or setup it expresses. For a Given, provide reusable scenario setup through builders/fixtures. For a When/Then/And, implement the smallest behavior that makes the line true. Do not implement later lines under this issue. Keep the linked full scenario context and follow Wyatt architecture rules.

**Acceptance**

- Given all earlier lines in each linked scenario are accepted, when the checkpoint runs through `And I continue to the intended destination or the onboarding step required by my account state`, then this line passes in every listed scenario context.
- The checkpoint evidence names the scenario IDs, target line, and command/run.
- All previously accepted checkpoints remain green.
- If this is the final line of a linked scenario, the original full scenario passes.

**Follow-up agent acceptance and handoff**

A different agent independently runs every linked checkpoint and reviews that the implementation matches this one line and preserves prior accepted behavior. The reviewer posts either `Accepted — <next issue ID> is ready` with evidence, or `Changes requested` with specific failures. The implementing agent does not self-accept. The next issue must not start until the follow-up agent accepts this issue.

**Depends on:** `ATDD-027`

---

### ATDD-029 — AUTH-012: Given I do not already have a Wyatt account for this provider identity

**Source:** [`e2e/features/login.feature:89`](../../e2e/features/login.feature#L89)  
**Labels:** none proposed (repository labels unavailable)  
**Milestone:** none  
**Assignee:** unassigned  
**Prerequisites:** ATDD-000

**Exact Gherkin line**

> `Given I do not already have a Wyatt account for this provider identity`

**Every scenario that uses this line**

- **AUTH-012 — Create a Wyatt account with a social provider**, step 1: [`e2e/features/login.feature:89`](../../e2e/features/login.feature#L89)

**Agent task**

Make only this exact Gherkin line executable and satisfy the behavior or setup it expresses. For a Given, provide reusable scenario setup through builders/fixtures. For a When/Then/And, implement the smallest behavior that makes the line true. Do not implement later lines under this issue. Keep the linked full scenario context and follow Wyatt architecture rules.

**Acceptance**

- Given all earlier lines in each linked scenario are accepted, when the checkpoint runs through `Given I do not already have a Wyatt account for this provider identity`, then this line passes in every listed scenario context.
- The checkpoint evidence names the scenario IDs, target line, and command/run.
- All previously accepted checkpoints remain green.
- If this is the final line of a linked scenario, the original full scenario passes.

**Follow-up agent acceptance and handoff**

A different agent independently runs every linked checkpoint and reviews that the implementation matches this one line and preserves prior accepted behavior. The reviewer posts either `Accepted — <next issue ID> is ready` with evidence, or `Changes requested` with specific failures. The implementing agent does not self-accept. The next issue must not start until the follow-up agent accepts this issue.

**Depends on:** `ATDD-000`

---

### ATDD-030 — AUTH-012: And the provider email does not match an existing Wyatt account as verified

**Source:** [`e2e/features/login.feature:90`](../../e2e/features/login.feature#L90)  
**Labels:** none proposed (repository labels unavailable)  
**Milestone:** none  
**Assignee:** unassigned  
**Prerequisites:** ATDD-029

**Exact Gherkin line**

> `And the provider email does not match an existing Wyatt account as verified`

**Every scenario that uses this line**

- **AUTH-012 — Create a Wyatt account with a social provider**, step 2: [`e2e/features/login.feature:90`](../../e2e/features/login.feature#L90)

**Agent task**

Make only this exact Gherkin line executable and satisfy the behavior or setup it expresses. For a Given, provide reusable scenario setup through builders/fixtures. For a When/Then/And, implement the smallest behavior that makes the line true. Do not implement later lines under this issue. Keep the linked full scenario context and follow Wyatt architecture rules.

**Acceptance**

- Given all earlier lines in each linked scenario are accepted, when the checkpoint runs through `And the provider email does not match an existing Wyatt account as verified`, then this line passes in every listed scenario context.
- The checkpoint evidence names the scenario IDs, target line, and command/run.
- All previously accepted checkpoints remain green.
- If this is the final line of a linked scenario, the original full scenario passes.

**Follow-up agent acceptance and handoff**

A different agent independently runs every linked checkpoint and reviews that the implementation matches this one line and preserves prior accepted behavior. The reviewer posts either `Accepted — <next issue ID> is ready` with evidence, or `Changes requested` with specific failures. The implementing agent does not self-accept. The next issue must not start until the follow-up agent accepts this issue.

**Depends on:** `ATDD-029`

---

### ATDD-031 — AUTH-012: When I choose to sign up with GitHub or Discord

**Source:** [`e2e/features/login.feature:91`](../../e2e/features/login.feature#L91)  
**Labels:** none proposed (repository labels unavailable)  
**Milestone:** none  
**Assignee:** unassigned  
**Prerequisites:** ATDD-030

**Exact Gherkin line**

> `When I choose to sign up with GitHub or Discord`

**Every scenario that uses this line**

- **AUTH-012 — Create a Wyatt account with a social provider**, step 3: [`e2e/features/login.feature:91`](../../e2e/features/login.feature#L91)

**Agent task**

Make only this exact Gherkin line executable and satisfy the behavior or setup it expresses. For a Given, provide reusable scenario setup through builders/fixtures. For a When/Then/And, implement the smallest behavior that makes the line true. Do not implement later lines under this issue. Keep the linked full scenario context and follow Wyatt architecture rules.

**Acceptance**

- Given all earlier lines in each linked scenario are accepted, when the checkpoint runs through `When I choose to sign up with GitHub or Discord`, then this line passes in every listed scenario context.
- The checkpoint evidence names the scenario IDs, target line, and command/run.
- All previously accepted checkpoints remain green.
- If this is the final line of a linked scenario, the original full scenario passes.

**Follow-up agent acceptance and handoff**

A different agent independently runs every linked checkpoint and reviews that the implementation matches this one line and preserves prior accepted behavior. The reviewer posts either `Accepted — <next issue ID> is ready` with evidence, or `Changes requested` with specific failures. The implementing agent does not self-accept. The next issue must not start until the follow-up agent accepts this issue.

**Depends on:** `ATDD-030`

---

### ATDD-032 — AUTH-012: Then Wyatt creates an account for my provider identity

**Source:** [`e2e/features/login.feature:92`](../../e2e/features/login.feature#L92)  
**Labels:** none proposed (repository labels unavailable)  
**Milestone:** none  
**Assignee:** unassigned  
**Prerequisites:** ATDD-031

**Exact Gherkin line**

> `Then Wyatt creates an account for my provider identity`

**Every scenario that uses this line**

- **AUTH-012 — Create a Wyatt account with a social provider**, step 4: [`e2e/features/login.feature:92`](../../e2e/features/login.feature#L92)

**Agent task**

Make only this exact Gherkin line executable and satisfy the behavior or setup it expresses. For a Given, provide reusable scenario setup through builders/fixtures. For a When/Then/And, implement the smallest behavior that makes the line true. Do not implement later lines under this issue. Keep the linked full scenario context and follow Wyatt architecture rules.

**Acceptance**

- Given all earlier lines in each linked scenario are accepted, when the checkpoint runs through `Then Wyatt creates an account for my provider identity`, then this line passes in every listed scenario context.
- The checkpoint evidence names the scenario IDs, target line, and command/run.
- All previously accepted checkpoints remain green.
- If this is the final line of a linked scenario, the original full scenario passes.

**Follow-up agent acceptance and handoff**

A different agent independently runs every linked checkpoint and reviews that the implementation matches this one line and preserves prior accepted behavior. The reviewer posts either `Accepted — <next issue ID> is ready` with evidence, or `Changes requested` with specific failures. The implementing agent does not self-accept. The next issue must not start until the follow-up agent accepts this issue.

**Depends on:** `ATDD-031`

---

### ATDD-033 — AUTH-018: Given I have signed up with GitHub or Discord

**Source:** [`e2e/features/login.feature:158`](../../e2e/features/login.feature#L158)  
**Labels:** none proposed (repository labels unavailable)  
**Milestone:** none  
**Assignee:** unassigned  
**Prerequisites:** ATDD-000

**Exact Gherkin line**

> `Given I have signed up with GitHub or Discord`

**Every scenario that uses this line**

- **AUTH-018 — Verify a contact email before joining an organization**, step 1: [`e2e/features/login.feature:158`](../../e2e/features/login.feature#L158)

**Agent task**

Make only this exact Gherkin line executable and satisfy the behavior or setup it expresses. For a Given, provide reusable scenario setup through builders/fixtures. For a When/Then/And, implement the smallest behavior that makes the line true. Do not implement later lines under this issue. Keep the linked full scenario context and follow Wyatt architecture rules.

**Acceptance**

- Given all earlier lines in each linked scenario are accepted, when the checkpoint runs through `Given I have signed up with GitHub or Discord`, then this line passes in every listed scenario context.
- The checkpoint evidence names the scenario IDs, target line, and command/run.
- All previously accepted checkpoints remain green.
- If this is the final line of a linked scenario, the original full scenario passes.

**Follow-up agent acceptance and handoff**

A different agent independently runs every linked checkpoint and reviews that the implementation matches this one line and preserves prior accepted behavior. The reviewer posts either `Accepted — <next issue ID> is ready` with evidence, or `Changes requested` with specific failures. The implementing agent does not self-accept. The next issue must not start until the follow-up agent accepts this issue.

**Depends on:** `ATDD-000`

---

### ATDD-034 — AUTH-018: And I do not yet belong to a Wyatt organization

**Source:** [`e2e/features/login.feature:159`](../../e2e/features/login.feature#L159)  
**Labels:** none proposed (repository labels unavailable)  
**Milestone:** none  
**Assignee:** unassigned  
**Prerequisites:** ATDD-033

**Exact Gherkin line**

> `And I do not yet belong to a Wyatt organization`

**Every scenario that uses this line**

- **AUTH-018 — Verify a contact email before joining an organization**, step 2: [`e2e/features/login.feature:159`](../../e2e/features/login.feature#L159)

**Agent task**

Make only this exact Gherkin line executable and satisfy the behavior or setup it expresses. For a Given, provide reusable scenario setup through builders/fixtures. For a When/Then/And, implement the smallest behavior that makes the line true. Do not implement later lines under this issue. Keep the linked full scenario context and follow Wyatt architecture rules.

**Acceptance**

- Given all earlier lines in each linked scenario are accepted, when the checkpoint runs through `And I do not yet belong to a Wyatt organization`, then this line passes in every listed scenario context.
- The checkpoint evidence names the scenario IDs, target line, and command/run.
- All previously accepted checkpoints remain green.
- If this is the final line of a linked scenario, the original full scenario passes.

**Follow-up agent acceptance and handoff**

A different agent independently runs every linked checkpoint and reviews that the implementation matches this one line and preserves prior accepted behavior. The reviewer posts either `Accepted — <next issue ID> is ready` with evidence, or `Changes requested` with specific failures. The implementing agent does not self-accept. The next issue must not start until the follow-up agent accepts this issue.

**Depends on:** `ATDD-033`

---

### ATDD-035 — AUTH-018: And I do not have a verified contact email address

**Source:** [`e2e/features/login.feature:160`](../../e2e/features/login.feature#L160)  
**Labels:** none proposed (repository labels unavailable)  
**Milestone:** none  
**Assignee:** unassigned  
**Prerequisites:** ATDD-034

**Exact Gherkin line**

> `And I do not have a verified contact email address`

**Every scenario that uses this line**

- **AUTH-018 — Verify a contact email before joining an organization**, step 3: [`e2e/features/login.feature:160`](../../e2e/features/login.feature#L160)

**Agent task**

Make only this exact Gherkin line executable and satisfy the behavior or setup it expresses. For a Given, provide reusable scenario setup through builders/fixtures. For a When/Then/And, implement the smallest behavior that makes the line true. Do not implement later lines under this issue. Keep the linked full scenario context and follow Wyatt architecture rules.

**Acceptance**

- Given all earlier lines in each linked scenario are accepted, when the checkpoint runs through `And I do not have a verified contact email address`, then this line passes in every listed scenario context.
- The checkpoint evidence names the scenario IDs, target line, and command/run.
- All previously accepted checkpoints remain green.
- If this is the final line of a linked scenario, the original full scenario passes.

**Follow-up agent acceptance and handoff**

A different agent independently runs every linked checkpoint and reviews that the implementation matches this one line and preserves prior accepted behavior. The reviewer posts either `Accepted — <next issue ID> is ready` with evidence, or `Changes requested` with specific failures. The implementing agent does not self-accept. The next issue must not start until the follow-up agent accepts this issue.

**Depends on:** `ATDD-034`

---

### ATDD-036 — AUTH-018: When I try to join an existing organization

**Source:** [`e2e/features/login.feature:161`](../../e2e/features/login.feature#L161)  
**Labels:** none proposed (repository labels unavailable)  
**Milestone:** none  
**Assignee:** unassigned  
**Prerequisites:** ATDD-035

**Exact Gherkin line**

> `When I try to join an existing organization`

**Every scenario that uses this line**

- **AUTH-018 — Verify a contact email before joining an organization**, step 4: [`e2e/features/login.feature:161`](../../e2e/features/login.feature#L161)

**Agent task**

Make only this exact Gherkin line executable and satisfy the behavior or setup it expresses. For a Given, provide reusable scenario setup through builders/fixtures. For a When/Then/And, implement the smallest behavior that makes the line true. Do not implement later lines under this issue. Keep the linked full scenario context and follow Wyatt architecture rules.

**Acceptance**

- Given all earlier lines in each linked scenario are accepted, when the checkpoint runs through `When I try to join an existing organization`, then this line passes in every listed scenario context.
- The checkpoint evidence names the scenario IDs, target line, and command/run.
- All previously accepted checkpoints remain green.
- If this is the final line of a linked scenario, the original full scenario passes.

**Follow-up agent acceptance and handoff**

A different agent independently runs every linked checkpoint and reviews that the implementation matches this one line and preserves prior accepted behavior. The reviewer posts either `Accepted — <next issue ID> is ready` with evidence, or `Changes requested` with specific failures. The implementing agent does not self-accept. The next issue must not start until the follow-up agent accepts this issue.

**Depends on:** `ATDD-035`

---

### ATDD-037 — AUTH-018: Then Wyatt asks me to provide and verify a contact email address

**Source:** [`e2e/features/login.feature:162`](../../e2e/features/login.feature#L162)  
**Labels:** none proposed (repository labels unavailable)  
**Milestone:** none  
**Assignee:** unassigned  
**Prerequisites:** ATDD-036

**Exact Gherkin line**

> `Then Wyatt asks me to provide and verify a contact email address`

**Every scenario that uses this line**

- **AUTH-018 — Verify a contact email before joining an organization**, step 5: [`e2e/features/login.feature:162`](../../e2e/features/login.feature#L162)

**Agent task**

Make only this exact Gherkin line executable and satisfy the behavior or setup it expresses. For a Given, provide reusable scenario setup through builders/fixtures. For a When/Then/And, implement the smallest behavior that makes the line true. Do not implement later lines under this issue. Keep the linked full scenario context and follow Wyatt architecture rules.

**Acceptance**

- Given all earlier lines in each linked scenario are accepted, when the checkpoint runs through `Then Wyatt asks me to provide and verify a contact email address`, then this line passes in every listed scenario context.
- The checkpoint evidence names the scenario IDs, target line, and command/run.
- All previously accepted checkpoints remain green.
- If this is the final line of a linked scenario, the original full scenario passes.

**Follow-up agent acceptance and handoff**

A different agent independently runs every linked checkpoint and reviews that the implementation matches this one line and preserves prior accepted behavior. The reviewer posts either `Accepted — <next issue ID> is ready` with evidence, or `Changes requested` with specific failures. The implementing agent does not self-accept. The next issue must not start until the follow-up agent accepts this issue.

**Depends on:** `ATDD-036`

---

### ATDD-038 — AUTH-018: And Wyatt does not associate my account with the organization until that email is verified

**Source:** [`e2e/features/login.feature:163`](../../e2e/features/login.feature#L163)  
**Labels:** none proposed (repository labels unavailable)  
**Milestone:** none  
**Assignee:** unassigned  
**Prerequisites:** ATDD-037

**Exact Gherkin line**

> `And Wyatt does not associate my account with the organization until that email is verified`

**Every scenario that uses this line**

- **AUTH-018 — Verify a contact email before joining an organization**, step 6: [`e2e/features/login.feature:163`](../../e2e/features/login.feature#L163)

**Agent task**

Make only this exact Gherkin line executable and satisfy the behavior or setup it expresses. For a Given, provide reusable scenario setup through builders/fixtures. For a When/Then/And, implement the smallest behavior that makes the line true. Do not implement later lines under this issue. Keep the linked full scenario context and follow Wyatt architecture rules.

**Acceptance**

- Given all earlier lines in each linked scenario are accepted, when the checkpoint runs through `And Wyatt does not associate my account with the organization until that email is verified`, then this line passes in every listed scenario context.
- The checkpoint evidence names the scenario IDs, target line, and command/run.
- All previously accepted checkpoints remain green.
- If this is the final line of a linked scenario, the original full scenario passes.

**Follow-up agent acceptance and handoff**

A different agent independently runs every linked checkpoint and reviews that the implementation matches this one line and preserves prior accepted behavior. The reviewer posts either `Accepted — <next issue ID> is ready` with evidence, or `Changes requested` with specific failures. The implementing agent does not self-accept. The next issue must not start until the follow-up agent accepts this issue.

**Depends on:** `ATDD-037`

---

### ATDD-039 — AUTH-018: When I verify the contact email address

**Source:** [`e2e/features/login.feature:164`](../../e2e/features/login.feature#L164)  
**Labels:** none proposed (repository labels unavailable)  
**Milestone:** none  
**Assignee:** unassigned  
**Prerequisites:** ATDD-038

**Exact Gherkin line**

> `When I verify the contact email address`

**Every scenario that uses this line**

- **AUTH-018 — Verify a contact email before joining an organization**, step 7: [`e2e/features/login.feature:164`](../../e2e/features/login.feature#L164)

**Agent task**

Make only this exact Gherkin line executable and satisfy the behavior or setup it expresses. For a Given, provide reusable scenario setup through builders/fixtures. For a When/Then/And, implement the smallest behavior that makes the line true. Do not implement later lines under this issue. Keep the linked full scenario context and follow Wyatt architecture rules.

**Acceptance**

- Given all earlier lines in each linked scenario are accepted, when the checkpoint runs through `When I verify the contact email address`, then this line passes in every listed scenario context.
- The checkpoint evidence names the scenario IDs, target line, and command/run.
- All previously accepted checkpoints remain green.
- If this is the final line of a linked scenario, the original full scenario passes.

**Follow-up agent acceptance and handoff**

A different agent independently runs every linked checkpoint and reviews that the implementation matches this one line and preserves prior accepted behavior. The reviewer posts either `Accepted — <next issue ID> is ready` with evidence, or `Changes requested` with specific failures. The implementing agent does not self-accept. The next issue must not start until the follow-up agent accepts this issue.

**Depends on:** `ATDD-038`

---

### ATDD-040 — AUTH-018: Then I can continue with the invitation or administrator approval process

**Source:** [`e2e/features/login.feature:165`](../../e2e/features/login.feature#L165)  
**Labels:** none proposed (repository labels unavailable)  
**Milestone:** none  
**Assignee:** unassigned  
**Prerequisites:** ATDD-039

**Exact Gherkin line**

> `Then I can continue with the invitation or administrator approval process`

**Every scenario that uses this line**

- **AUTH-018 — Verify a contact email before joining an organization**, step 8: [`e2e/features/login.feature:165`](../../e2e/features/login.feature#L165)

**Agent task**

Make only this exact Gherkin line executable and satisfy the behavior or setup it expresses. For a Given, provide reusable scenario setup through builders/fixtures. For a When/Then/And, implement the smallest behavior that makes the line true. Do not implement later lines under this issue. Keep the linked full scenario context and follow Wyatt architecture rules.

**Acceptance**

- Given all earlier lines in each linked scenario are accepted, when the checkpoint runs through `Then I can continue with the invitation or administrator approval process`, then this line passes in every listed scenario context.
- The checkpoint evidence names the scenario IDs, target line, and command/run.
- All previously accepted checkpoints remain green.
- If this is the final line of a linked scenario, the original full scenario passes.

**Follow-up agent acceptance and handoff**

A different agent independently runs every linked checkpoint and reviews that the implementation matches this one line and preserves prior accepted behavior. The reviewer posts either `Accepted — <next issue ID> is ready` with evidence, or `Changes requested` with specific failures. The implementing agent does not self-accept. The next issue must not start until the follow-up agent accepts this issue.

**Depends on:** `ATDD-039`

---

### ATDD-041 — AUTH-020: Given I have a valid contractor onboarding invitation for a pre-approved organization

**Source:** [`e2e/features/login.feature:133`](../../e2e/features/login.feature#L133)  
**Labels:** none proposed (repository labels unavailable)  
**Milestone:** none  
**Assignee:** unassigned  
**Prerequisites:** ATDD-000

**Exact Gherkin line**

> `Given I have a valid contractor onboarding invitation for a pre-approved organization`

**Every scenario that uses this line**

- **AUTH-020 — Continue from a contractor invitation into the invited organization's onboarding**, step 1: [`e2e/features/login.feature:133`](../../e2e/features/login.feature#L133)

**Agent task**

Make only this exact Gherkin line executable and satisfy the behavior or setup it expresses. For a Given, provide reusable scenario setup through builders/fixtures. For a When/Then/And, implement the smallest behavior that makes the line true. Do not implement later lines under this issue. Keep the linked full scenario context and follow Wyatt architecture rules.

**Acceptance**

- Given all earlier lines in each linked scenario are accepted, when the checkpoint runs through `Given I have a valid contractor onboarding invitation for a pre-approved organization`, then this line passes in every listed scenario context.
- The checkpoint evidence names the scenario IDs, target line, and command/run.
- All previously accepted checkpoints remain green.
- If this is the final line of a linked scenario, the original full scenario passes.

**Follow-up agent acceptance and handoff**

A different agent independently runs every linked checkpoint and reviews that the implementation matches this one line and preserves prior accepted behavior. The reviewer posts either `Accepted — <next issue ID> is ready` with evidence, or `Changes requested` with specific failures. The implementing agent does not self-accept. The next issue must not start until the follow-up agent accepts this issue.

**Depends on:** `ATDD-000`

---

### ATDD-042 — AUTH-020: And the invitation is addressed to a specific email

**Source:** [`e2e/features/login.feature:134`](../../e2e/features/login.feature#L134)  
**Labels:** none proposed (repository labels unavailable)  
**Milestone:** none  
**Assignee:** unassigned  
**Prerequisites:** ATDD-041

**Exact Gherkin line**

> `And the invitation is addressed to a specific email`

**Every scenario that uses this line**

- **AUTH-020 — Continue from a contractor invitation into the invited organization's onboarding**, step 2: [`e2e/features/login.feature:134`](../../e2e/features/login.feature#L134)

**Agent task**

Make only this exact Gherkin line executable and satisfy the behavior or setup it expresses. For a Given, provide reusable scenario setup through builders/fixtures. For a When/Then/And, implement the smallest behavior that makes the line true. Do not implement later lines under this issue. Keep the linked full scenario context and follow Wyatt architecture rules.

**Acceptance**

- Given all earlier lines in each linked scenario are accepted, when the checkpoint runs through `And the invitation is addressed to a specific email`, then this line passes in every listed scenario context.
- The checkpoint evidence names the scenario IDs, target line, and command/run.
- All previously accepted checkpoints remain green.
- If this is the final line of a linked scenario, the original full scenario passes.

**Follow-up agent acceptance and handoff**

A different agent independently runs every linked checkpoint and reviews that the implementation matches this one line and preserves prior accepted behavior. The reviewer posts either `Accepted — <next issue ID> is ready` with evidence, or `Changes requested` with specific failures. The implementing agent does not self-accept. The next issue must not start until the follow-up agent accepts this issue.

**Depends on:** `ATDD-041`

---

### ATDD-043 — AUTH-020: And I have followed the invitation link

**Source:** [`e2e/features/login.feature:135`](../../e2e/features/login.feature#L135)  
**Labels:** none proposed (repository labels unavailable)  
**Milestone:** none  
**Assignee:** unassigned  
**Prerequisites:** ATDD-042

**Exact Gherkin line**

> `And I have followed the invitation link`

**Every scenario that uses this line**

- **AUTH-020 — Continue from a contractor invitation into the invited organization's onboarding**, step 3: [`e2e/features/login.feature:135`](../../e2e/features/login.feature#L135)

**Agent task**

Make only this exact Gherkin line executable and satisfy the behavior or setup it expresses. For a Given, provide reusable scenario setup through builders/fixtures. For a When/Then/And, implement the smallest behavior that makes the line true. Do not implement later lines under this issue. Keep the linked full scenario context and follow Wyatt architecture rules.

**Acceptance**

- Given all earlier lines in each linked scenario are accepted, when the checkpoint runs through `And I have followed the invitation link`, then this line passes in every listed scenario context.
- The checkpoint evidence names the scenario IDs, target line, and command/run.
- All previously accepted checkpoints remain green.
- If this is the final line of a linked scenario, the original full scenario passes.

**Follow-up agent acceptance and handoff**

A different agent independently runs every linked checkpoint and reviews that the implementation matches this one line and preserves prior accepted behavior. The reviewer posts either `Accepted — <next issue ID> is ready` with evidence, or `Changes requested` with specific failures. The implementing agent does not self-accept. The next issue must not start until the follow-up agent accepts this issue.

**Depends on:** `ATDD-042`

---

### ATDD-044 — AUTH-020: When I authenticate with a configured provider

**Source:** [`e2e/features/login.feature:136`](../../e2e/features/login.feature#L136)  
**Labels:** none proposed (repository labels unavailable)  
**Milestone:** none  
**Assignee:** unassigned  
**Prerequisites:** ATDD-043

**Exact Gherkin line**

> `When I authenticate with a configured provider`

**Every scenario that uses this line**

- **AUTH-020 — Continue from a contractor invitation into the invited organization's onboarding**, step 4: [`e2e/features/login.feature:136`](../../e2e/features/login.feature#L136)

**Agent task**

Make only this exact Gherkin line executable and satisfy the behavior or setup it expresses. For a Given, provide reusable scenario setup through builders/fixtures. For a When/Then/And, implement the smallest behavior that makes the line true. Do not implement later lines under this issue. Keep the linked full scenario context and follow Wyatt architecture rules.

**Acceptance**

- Given all earlier lines in each linked scenario are accepted, when the checkpoint runs through `When I authenticate with a configured provider`, then this line passes in every listed scenario context.
- The checkpoint evidence names the scenario IDs, target line, and command/run.
- All previously accepted checkpoints remain green.
- If this is the final line of a linked scenario, the original full scenario passes.

**Follow-up agent acceptance and handoff**

A different agent independently runs every linked checkpoint and reviews that the implementation matches this one line and preserves prior accepted behavior. The reviewer posts either `Accepted — <next issue ID> is ready` with evidence, or `Changes requested` with specific failures. The implementing agent does not self-accept. The next issue must not start until the follow-up agent accepts this issue.

**Depends on:** `ATDD-043`

---

### ATDD-045 — AUTH-020: Then Wyatt creates or authenticates my provider account according to the account-linking rules

**Source:** [`e2e/features/login.feature:137`](../../e2e/features/login.feature#L137)  
**Labels:** none proposed (repository labels unavailable)  
**Milestone:** none  
**Assignee:** unassigned  
**Prerequisites:** ATDD-044

**Exact Gherkin line**

> `Then Wyatt creates or authenticates my provider account according to the account-linking rules`

**Every scenario that uses this line**

- **AUTH-020 — Continue from a contractor invitation into the invited organization's onboarding**, step 5: [`e2e/features/login.feature:137`](../../e2e/features/login.feature#L137)

**Agent task**

Make only this exact Gherkin line executable and satisfy the behavior or setup it expresses. For a Given, provide reusable scenario setup through builders/fixtures. For a When/Then/And, implement the smallest behavior that makes the line true. Do not implement later lines under this issue. Keep the linked full scenario context and follow Wyatt architecture rules.

**Acceptance**

- Given all earlier lines in each linked scenario are accepted, when the checkpoint runs through `Then Wyatt creates or authenticates my provider account according to the account-linking rules`, then this line passes in every listed scenario context.
- The checkpoint evidence names the scenario IDs, target line, and command/run.
- All previously accepted checkpoints remain green.
- If this is the final line of a linked scenario, the original full scenario passes.

**Follow-up agent acceptance and handoff**

A different agent independently runs every linked checkpoint and reviews that the implementation matches this one line and preserves prior accepted behavior. The reviewer posts either `Accepted — <next issue ID> is ready` with evidence, or `Changes requested` with specific failures. The implementing agent does not self-accept. The next issue must not start until the follow-up agent accepts this issue.

**Depends on:** `ATDD-044`

---

### ATDD-046 — AUTH-020: And Wyatt accepts a provider email marked verified as my contact email when it matches the invitation address

**Source:** [`e2e/features/login.feature:138`](../../e2e/features/login.feature#L138)  
**Labels:** none proposed (repository labels unavailable)  
**Milestone:** none  
**Assignee:** unassigned  
**Prerequisites:** ATDD-045

**Exact Gherkin line**

> `And Wyatt accepts a provider email marked verified as my contact email when it matches the invitation address`

**Every scenario that uses this line**

- **AUTH-020 — Continue from a contractor invitation into the invited organization's onboarding**, step 6: [`e2e/features/login.feature:138`](../../e2e/features/login.feature#L138)

**Agent task**

Make only this exact Gherkin line executable and satisfy the behavior or setup it expresses. For a Given, provide reusable scenario setup through builders/fixtures. For a When/Then/And, implement the smallest behavior that makes the line true. Do not implement later lines under this issue. Keep the linked full scenario context and follow Wyatt architecture rules.

**Acceptance**

- Given all earlier lines in each linked scenario are accepted, when the checkpoint runs through `And Wyatt accepts a provider email marked verified as my contact email when it matches the invitation address`, then this line passes in every listed scenario context.
- The checkpoint evidence names the scenario IDs, target line, and command/run.
- All previously accepted checkpoints remain green.
- If this is the final line of a linked scenario, the original full scenario passes.

**Follow-up agent acceptance and handoff**

A different agent independently runs every linked checkpoint and reviews that the implementation matches this one line and preserves prior accepted behavior. The reviewer posts either `Accepted — <next issue ID> is ready` with evidence, or `Changes requested` with specific failures. The implementing agent does not self-accept. The next issue must not start until the follow-up agent accepts this issue.

**Depends on:** `ATDD-045`

---

### ATDD-047 — AUTH-020: And when my provider supplies no verified email, Wyatt asks me to provide and verify the invitation address

**Source:** [`e2e/features/login.feature:139`](../../e2e/features/login.feature#L139)  
**Labels:** none proposed (repository labels unavailable)  
**Milestone:** none  
**Assignee:** unassigned  
**Prerequisites:** ATDD-046

**Exact Gherkin line**

> `And when my provider supplies no verified email, Wyatt asks me to provide and verify the invitation address`

**Every scenario that uses this line**

- **AUTH-020 — Continue from a contractor invitation into the invited organization's onboarding**, step 7: [`e2e/features/login.feature:139`](../../e2e/features/login.feature#L139)

**Agent task**

Make only this exact Gherkin line executable and satisfy the behavior or setup it expresses. For a Given, provide reusable scenario setup through builders/fixtures. For a When/Then/And, implement the smallest behavior that makes the line true. Do not implement later lines under this issue. Keep the linked full scenario context and follow Wyatt architecture rules.

**Acceptance**

- Given all earlier lines in each linked scenario are accepted, when the checkpoint runs through `And when my provider supplies no verified email, Wyatt asks me to provide and verify the invitation address`, then this line passes in every listed scenario context.
- The checkpoint evidence names the scenario IDs, target line, and command/run.
- All previously accepted checkpoints remain green.
- If this is the final line of a linked scenario, the original full scenario passes.

**Follow-up agent acceptance and handoff**

A different agent independently runs every linked checkpoint and reviews that the implementation matches this one line and preserves prior accepted behavior. The reviewer posts either `Accepted — <next issue ID> is ready` with evidence, or `Changes requested` with specific failures. The implementing agent does not self-accept. The next issue must not start until the follow-up agent accepts this issue.

**Depends on:** `ATDD-046`

---

### ATDD-048 — AUTH-020: When my verified contact email matches the invitation address

**Source:** [`e2e/features/login.feature:140`](../../e2e/features/login.feature#L140)  
**Labels:** none proposed (repository labels unavailable)  
**Milestone:** none  
**Assignee:** unassigned  
**Prerequisites:** ATDD-047

**Exact Gherkin line**

> `When my verified contact email matches the invitation address`

**Every scenario that uses this line**

- **AUTH-020 — Continue from a contractor invitation into the invited organization's onboarding**, step 8: [`e2e/features/login.feature:140`](../../e2e/features/login.feature#L140)

**Agent task**

Make only this exact Gherkin line executable and satisfy the behavior or setup it expresses. For a Given, provide reusable scenario setup through builders/fixtures. For a When/Then/And, implement the smallest behavior that makes the line true. Do not implement later lines under this issue. Keep the linked full scenario context and follow Wyatt architecture rules.

**Acceptance**

- Given all earlier lines in each linked scenario are accepted, when the checkpoint runs through `When my verified contact email matches the invitation address`, then this line passes in every listed scenario context.
- The checkpoint evidence names the scenario IDs, target line, and command/run.
- All previously accepted checkpoints remain green.
- If this is the final line of a linked scenario, the original full scenario passes.

**Follow-up agent acceptance and handoff**

A different agent independently runs every linked checkpoint and reviews that the implementation matches this one line and preserves prior accepted behavior. The reviewer posts either `Accepted — <next issue ID> is ready` with evidence, or `Changes requested` with specific failures. The implementing agent does not self-accept. The next issue must not start until the follow-up agent accepts this issue.

**Depends on:** `ATDD-047`

---

### ATDD-049 — AUTH-020: And Wyatt associates my account with the organization authorized by the invitation

**Source:** [`e2e/features/login.feature:141`](../../e2e/features/login.feature#L141)  
**Labels:** none proposed (repository labels unavailable)  
**Milestone:** none  
**Assignee:** unassigned  
**Prerequisites:** ATDD-048

**Exact Gherkin line**

> `And Wyatt associates my account with the organization authorized by the invitation`

**Every scenario that uses this line**

- **AUTH-020 — Continue from a contractor invitation into the invited organization's onboarding**, step 9: [`e2e/features/login.feature:141`](../../e2e/features/login.feature#L141)

**Agent task**

Make only this exact Gherkin line executable and satisfy the behavior or setup it expresses. For a Given, provide reusable scenario setup through builders/fixtures. For a When/Then/And, implement the smallest behavior that makes the line true. Do not implement later lines under this issue. Keep the linked full scenario context and follow Wyatt architecture rules.

**Acceptance**

- Given all earlier lines in each linked scenario are accepted, when the checkpoint runs through `And Wyatt associates my account with the organization authorized by the invitation`, then this line passes in every listed scenario context.
- The checkpoint evidence names the scenario IDs, target line, and command/run.
- All previously accepted checkpoints remain green.
- If this is the final line of a linked scenario, the original full scenario passes.

**Follow-up agent acceptance and handoff**

A different agent independently runs every linked checkpoint and reviews that the implementation matches this one line and preserves prior accepted behavior. The reviewer posts either `Accepted — <next issue ID> is ready` with evidence, or `Changes requested` with specific failures. The implementing agent does not self-accept. The next issue must not start until the follow-up agent accepts this issue.

**Depends on:** `ATDD-048`

---

### ATDD-050 — AUTH-020: And Wyatt grants me access only to that organization

**Source:** [`e2e/features/login.feature:142`](../../e2e/features/login.feature#L142)  
**Labels:** none proposed (repository labels unavailable)  
**Milestone:** none  
**Assignee:** unassigned  
**Prerequisites:** ATDD-049

**Exact Gherkin line**

> `And Wyatt grants me access only to that organization`

**Every scenario that uses this line**

- **AUTH-020 — Continue from a contractor invitation into the invited organization's onboarding**, step 10: [`e2e/features/login.feature:142`](../../e2e/features/login.feature#L142)

**Agent task**

Make only this exact Gherkin line executable and satisfy the behavior or setup it expresses. For a Given, provide reusable scenario setup through builders/fixtures. For a When/Then/And, implement the smallest behavior that makes the line true. Do not implement later lines under this issue. Keep the linked full scenario context and follow Wyatt architecture rules.

**Acceptance**

- Given all earlier lines in each linked scenario are accepted, when the checkpoint runs through `And Wyatt grants me access only to that organization`, then this line passes in every listed scenario context.
- The checkpoint evidence names the scenario IDs, target line, and command/run.
- All previously accepted checkpoints remain green.
- If this is the final line of a linked scenario, the original full scenario passes.

**Follow-up agent acceptance and handoff**

A different agent independently runs every linked checkpoint and reviews that the implementation matches this one line and preserves prior accepted behavior. The reviewer posts either `Accepted — <next issue ID> is ready` with evidence, or `Changes requested` with specific failures. The implementing agent does not self-accept. The next issue must not start until the follow-up agent accepts this issue.

**Depends on:** `ATDD-049`

---

### ATDD-051 — AUTH-020: And Wyatt takes me to the contractor onboarding entry point for that organization

**Source:** [`e2e/features/login.feature:143`](../../e2e/features/login.feature#L143)  
**Labels:** none proposed (repository labels unavailable)  
**Milestone:** none  
**Assignee:** unassigned  
**Prerequisites:** ATDD-050

**Exact Gherkin line**

> `And Wyatt takes me to the contractor onboarding entry point for that organization`

**Every scenario that uses this line**

- **AUTH-020 — Continue from a contractor invitation into the invited organization's onboarding**, step 11: [`e2e/features/login.feature:143`](../../e2e/features/login.feature#L143)

**Agent task**

Make only this exact Gherkin line executable and satisfy the behavior or setup it expresses. For a Given, provide reusable scenario setup through builders/fixtures. For a When/Then/And, implement the smallest behavior that makes the line true. Do not implement later lines under this issue. Keep the linked full scenario context and follow Wyatt architecture rules.

**Acceptance**

- Given all earlier lines in each linked scenario are accepted, when the checkpoint runs through `And Wyatt takes me to the contractor onboarding entry point for that organization`, then this line passes in every listed scenario context.
- The checkpoint evidence names the scenario IDs, target line, and command/run.
- All previously accepted checkpoints remain green.
- If this is the final line of a linked scenario, the original full scenario passes.

**Follow-up agent acceptance and handoff**

A different agent independently runs every linked checkpoint and reviews that the implementation matches this one line and preserves prior accepted behavior. The reviewer posts either `Accepted — <next issue ID> is ready` with evidence, or `Changes requested` with specific failures. The implementing agent does not self-accept. The next issue must not start until the follow-up agent accepts this issue.

**Depends on:** `ATDD-050`

---

### ATDD-052 — AUTH-020: And Wyatt does not ask me to create or choose another organization

**Source:** [`e2e/features/login.feature:144`](../../e2e/features/login.feature#L144)  
**Labels:** none proposed (repository labels unavailable)  
**Milestone:** none  
**Assignee:** unassigned  
**Prerequisites:** ATDD-051

**Exact Gherkin line**

> `And Wyatt does not ask me to create or choose another organization`

**Every scenario that uses this line**

- **AUTH-020 — Continue from a contractor invitation into the invited organization's onboarding**, step 12: [`e2e/features/login.feature:144`](../../e2e/features/login.feature#L144)

**Agent task**

Make only this exact Gherkin line executable and satisfy the behavior or setup it expresses. For a Given, provide reusable scenario setup through builders/fixtures. For a When/Then/And, implement the smallest behavior that makes the line true. Do not implement later lines under this issue. Keep the linked full scenario context and follow Wyatt architecture rules.

**Acceptance**

- Given all earlier lines in each linked scenario are accepted, when the checkpoint runs through `And Wyatt does not ask me to create or choose another organization`, then this line passes in every listed scenario context.
- The checkpoint evidence names the scenario IDs, target line, and command/run.
- All previously accepted checkpoints remain green.
- If this is the final line of a linked scenario, the original full scenario passes.

**Follow-up agent acceptance and handoff**

A different agent independently runs every linked checkpoint and reviews that the implementation matches this one line and preserves prior accepted behavior. The reviewer posts either `Accepted — <next issue ID> is ready` with evidence, or `Changes requested` with specific failures. The implementing agent does not self-accept. The next issue must not start until the follow-up agent accepts this issue.

**Depends on:** `ATDD-051`

---

### ATDD-053 — AUTH-021: Given I have a valid contractor onboarding invitation addressed to one email

**Source:** [`e2e/features/login.feature:148`](../../e2e/features/login.feature#L148)  
**Labels:** none proposed (repository labels unavailable)  
**Milestone:** none  
**Assignee:** unassigned  
**Prerequisites:** ATDD-000

**Exact Gherkin line**

> `Given I have a valid contractor onboarding invitation addressed to one email`

**Every scenario that uses this line**

- **AUTH-021 — Keep organization access blocked when my verified email does not match the contractor invitation**, step 1: [`e2e/features/login.feature:148`](../../e2e/features/login.feature#L148)

**Agent task**

Make only this exact Gherkin line executable and satisfy the behavior or setup it expresses. For a Given, provide reusable scenario setup through builders/fixtures. For a When/Then/And, implement the smallest behavior that makes the line true. Do not implement later lines under this issue. Keep the linked full scenario context and follow Wyatt architecture rules.

**Acceptance**

- Given all earlier lines in each linked scenario are accepted, when the checkpoint runs through `Given I have a valid contractor onboarding invitation addressed to one email`, then this line passes in every listed scenario context.
- The checkpoint evidence names the scenario IDs, target line, and command/run.
- All previously accepted checkpoints remain green.
- If this is the final line of a linked scenario, the original full scenario passes.

**Follow-up agent acceptance and handoff**

A different agent independently runs every linked checkpoint and reviews that the implementation matches this one line and preserves prior accepted behavior. The reviewer posts either `Accepted — <next issue ID> is ready` with evidence, or `Changes requested` with specific failures. The implementing agent does not self-accept. The next issue must not start until the follow-up agent accepts this issue.

**Depends on:** `ATDD-000`

---

### ATDD-054 — AUTH-021: And I authenticate with a Wyatt account whose verified contact email is different

**Source:** [`e2e/features/login.feature:149`](../../e2e/features/login.feature#L149)  
**Labels:** none proposed (repository labels unavailable)  
**Milestone:** none  
**Assignee:** unassigned  
**Prerequisites:** ATDD-053

**Exact Gherkin line**

> `And I authenticate with a Wyatt account whose verified contact email is different`

**Every scenario that uses this line**

- **AUTH-021 — Keep organization access blocked when my verified email does not match the contractor invitation**, step 2: [`e2e/features/login.feature:149`](../../e2e/features/login.feature#L149)

**Agent task**

Make only this exact Gherkin line executable and satisfy the behavior or setup it expresses. For a Given, provide reusable scenario setup through builders/fixtures. For a When/Then/And, implement the smallest behavior that makes the line true. Do not implement later lines under this issue. Keep the linked full scenario context and follow Wyatt architecture rules.

**Acceptance**

- Given all earlier lines in each linked scenario are accepted, when the checkpoint runs through `And I authenticate with a Wyatt account whose verified contact email is different`, then this line passes in every listed scenario context.
- The checkpoint evidence names the scenario IDs, target line, and command/run.
- All previously accepted checkpoints remain green.
- If this is the final line of a linked scenario, the original full scenario passes.

**Follow-up agent acceptance and handoff**

A different agent independently runs every linked checkpoint and reviews that the implementation matches this one line and preserves prior accepted behavior. The reviewer posts either `Accepted — <next issue ID> is ready` with evidence, or `Changes requested` with specific failures. The implementing agent does not self-accept. The next issue must not start until the follow-up agent accepts this issue.

**Depends on:** `ATDD-053`

---

### ATDD-055 — AUTH-021: When I try to redeem the invitation

**Source:** [`e2e/features/login.feature:150`](../../e2e/features/login.feature#L150)  
**Labels:** none proposed (repository labels unavailable)  
**Milestone:** none  
**Assignee:** unassigned  
**Prerequisites:** ATDD-054

**Exact Gherkin line**

> `When I try to redeem the invitation`

**Every scenario that uses this line**

- **AUTH-021 — Keep organization access blocked when my verified email does not match the contractor invitation**, step 3: [`e2e/features/login.feature:150`](../../e2e/features/login.feature#L150)

**Agent task**

Make only this exact Gherkin line executable and satisfy the behavior or setup it expresses. For a Given, provide reusable scenario setup through builders/fixtures. For a When/Then/And, implement the smallest behavior that makes the line true. Do not implement later lines under this issue. Keep the linked full scenario context and follow Wyatt architecture rules.

**Acceptance**

- Given all earlier lines in each linked scenario are accepted, when the checkpoint runs through `When I try to redeem the invitation`, then this line passes in every listed scenario context.
- The checkpoint evidence names the scenario IDs, target line, and command/run.
- All previously accepted checkpoints remain green.
- If this is the final line of a linked scenario, the original full scenario passes.

**Follow-up agent acceptance and handoff**

A different agent independently runs every linked checkpoint and reviews that the implementation matches this one line and preserves prior accepted behavior. The reviewer posts either `Accepted — <next issue ID> is ready` with evidence, or `Changes requested` with specific failures. The implementing agent does not self-accept. The next issue must not start until the follow-up agent accepts this issue.

**Depends on:** `ATDD-054`

---

### ATDD-056 — AUTH-021: Then Wyatt does not associate my account with the invited organization

**Source:** [`e2e/features/login.feature:151`](../../e2e/features/login.feature#L151)  
**Labels:** none proposed (repository labels unavailable)  
**Milestone:** none  
**Assignee:** unassigned  
**Prerequisites:** ATDD-055

**Exact Gherkin line**

> `Then Wyatt does not associate my account with the invited organization`

**Every scenario that uses this line**

- **AUTH-021 — Keep organization access blocked when my verified email does not match the contractor invitation**, step 4: [`e2e/features/login.feature:151`](../../e2e/features/login.feature#L151)

**Agent task**

Make only this exact Gherkin line executable and satisfy the behavior or setup it expresses. For a Given, provide reusable scenario setup through builders/fixtures. For a When/Then/And, implement the smallest behavior that makes the line true. Do not implement later lines under this issue. Keep the linked full scenario context and follow Wyatt architecture rules.

**Acceptance**

- Given all earlier lines in each linked scenario are accepted, when the checkpoint runs through `Then Wyatt does not associate my account with the invited organization`, then this line passes in every listed scenario context.
- The checkpoint evidence names the scenario IDs, target line, and command/run.
- All previously accepted checkpoints remain green.
- If this is the final line of a linked scenario, the original full scenario passes.

**Follow-up agent acceptance and handoff**

A different agent independently runs every linked checkpoint and reviews that the implementation matches this one line and preserves prior accepted behavior. The reviewer posts either `Accepted — <next issue ID> is ready` with evidence, or `Changes requested` with specific failures. The implementing agent does not self-accept. The next issue must not start until the follow-up agent accepts this issue.

**Depends on:** `ATDD-055`

---

### ATDD-057 — AUTH-021: And Wyatt does not grant me access to the organization's contractor onboarding

**Source:** [`e2e/features/login.feature:152`](../../e2e/features/login.feature#L152)  
**Labels:** none proposed (repository labels unavailable)  
**Milestone:** none  
**Assignee:** unassigned  
**Prerequisites:** ATDD-056

**Exact Gherkin line**

> `And Wyatt does not grant me access to the organization's contractor onboarding`

**Every scenario that uses this line**

- **AUTH-021 — Keep organization access blocked when my verified email does not match the contractor invitation**, step 5: [`e2e/features/login.feature:152`](../../e2e/features/login.feature#L152)

**Agent task**

Make only this exact Gherkin line executable and satisfy the behavior or setup it expresses. For a Given, provide reusable scenario setup through builders/fixtures. For a When/Then/And, implement the smallest behavior that makes the line true. Do not implement later lines under this issue. Keep the linked full scenario context and follow Wyatt architecture rules.

**Acceptance**

- Given all earlier lines in each linked scenario are accepted, when the checkpoint runs through `And Wyatt does not grant me access to the organization's contractor onboarding`, then this line passes in every listed scenario context.
- The checkpoint evidence names the scenario IDs, target line, and command/run.
- All previously accepted checkpoints remain green.
- If this is the final line of a linked scenario, the original full scenario passes.

**Follow-up agent acceptance and handoff**

A different agent independently runs every linked checkpoint and reviews that the implementation matches this one line and preserves prior accepted behavior. The reviewer posts either `Accepted — <next issue ID> is ready` with evidence, or `Changes requested` with specific failures. The implementing agent does not self-accept. The next issue must not start until the follow-up agent accepts this issue.

**Depends on:** `ATDD-056`

---

### ATDD-058 — AUTH-021: And Wyatt explains that the verified contact email must match the invitation address

**Source:** [`e2e/features/login.feature:153`](../../e2e/features/login.feature#L153)  
**Labels:** none proposed (repository labels unavailable)  
**Milestone:** none  
**Assignee:** unassigned  
**Prerequisites:** ATDD-057

**Exact Gherkin line**

> `And Wyatt explains that the verified contact email must match the invitation address`

**Every scenario that uses this line**

- **AUTH-021 — Keep organization access blocked when my verified email does not match the contractor invitation**, step 6: [`e2e/features/login.feature:153`](../../e2e/features/login.feature#L153)

**Agent task**

Make only this exact Gherkin line executable and satisfy the behavior or setup it expresses. For a Given, provide reusable scenario setup through builders/fixtures. For a When/Then/And, implement the smallest behavior that makes the line true. Do not implement later lines under this issue. Keep the linked full scenario context and follow Wyatt architecture rules.

**Acceptance**

- Given all earlier lines in each linked scenario are accepted, when the checkpoint runs through `And Wyatt explains that the verified contact email must match the invitation address`, then this line passes in every listed scenario context.
- The checkpoint evidence names the scenario IDs, target line, and command/run.
- All previously accepted checkpoints remain green.
- If this is the final line of a linked scenario, the original full scenario passes.

**Follow-up agent acceptance and handoff**

A different agent independently runs every linked checkpoint and reviews that the implementation matches this one line and preserves prior accepted behavior. The reviewer posts either `Accepted — <next issue ID> is ready` with evidence, or `Changes requested` with specific failures. The implementing agent does not self-accept. The next issue must not start until the follow-up agent accepts this issue.

**Depends on:** `ATDD-057`

---

### ATDD-059 — AUTH-021: And I can retry after verifying the invitation address as my contact email

**Source:** [`e2e/features/login.feature:154`](../../e2e/features/login.feature#L154)  
**Labels:** none proposed (repository labels unavailable)  
**Milestone:** none  
**Assignee:** unassigned  
**Prerequisites:** ATDD-058

**Exact Gherkin line**

> `And I can retry after verifying the invitation address as my contact email`

**Every scenario that uses this line**

- **AUTH-021 — Keep organization access blocked when my verified email does not match the contractor invitation**, step 7: [`e2e/features/login.feature:154`](../../e2e/features/login.feature#L154)

**Agent task**

Make only this exact Gherkin line executable and satisfy the behavior or setup it expresses. For a Given, provide reusable scenario setup through builders/fixtures. For a When/Then/And, implement the smallest behavior that makes the line true. Do not implement later lines under this issue. Keep the linked full scenario context and follow Wyatt architecture rules.

**Acceptance**

- Given all earlier lines in each linked scenario are accepted, when the checkpoint runs through `And I can retry after verifying the invitation address as my contact email`, then this line passes in every listed scenario context.
- The checkpoint evidence names the scenario IDs, target line, and command/run.
- All previously accepted checkpoints remain green.
- If this is the final line of a linked scenario, the original full scenario passes.

**Follow-up agent acceptance and handoff**

A different agent independently runs every linked checkpoint and reviews that the implementation matches this one line and preserves prior accepted behavior. The reviewer posts either `Accepted — <next issue ID> is ready` with evidence, or `Changes requested` with specific failures. The implementing agent does not self-accept. The next issue must not start until the follow-up agent accepts this issue.

**Depends on:** `ATDD-058`

---

### ATDD-060 — ONBOARDING-002: And the contractor can access the onboarding entry point

**Source:** [`e2e/features/onboarding/contractor.feature:36`](../../e2e/features/onboarding/contractor.feature#L36)  
**Labels:** none proposed (repository labels unavailable)  
**Milestone:** none  
**Assignee:** unassigned  
**Prerequisites:** ATDD-009

**Exact Gherkin line**

> `And the contractor can access the onboarding entry point`

**Every scenario that uses this line**

- **ONBOARDING-002 — Start United States contractor onboarding for a pre-approved organization**, step 3: [`e2e/features/onboarding/contractor.feature:36`](../../e2e/features/onboarding/contractor.feature#L36)

**Agent task**

Make only this exact Gherkin line executable and satisfy the behavior or setup it expresses. For a Given, provide reusable scenario setup through builders/fixtures. For a When/Then/And, implement the smallest behavior that makes the line true. Do not implement later lines under this issue. Keep the linked full scenario context and follow Wyatt architecture rules.

**Acceptance**

- Given all earlier lines in each linked scenario are accepted, when the checkpoint runs through `And the contractor can access the onboarding entry point`, then this line passes in every listed scenario context.
- The checkpoint evidence names the scenario IDs, target line, and command/run.
- All previously accepted checkpoints remain green.
- If this is the final line of a linked scenario, the original full scenario passes.

**Follow-up agent acceptance and handoff**

A different agent independently runs every linked checkpoint and reviews that the implementation matches this one line and preserves prior accepted behavior. The reviewer posts either `Accepted — <next issue ID> is ready` with evidence, or `Changes requested` with specific failures. The implementing agent does not self-accept. The next issue must not start until the follow-up agent accepts this issue.

**Depends on:** `ATDD-009`

---

### ATDD-061 — ONBOARDING-002: And the engagement's work state and start date are recorded

**Source:** [`e2e/features/onboarding/contractor.feature:37`](../../e2e/features/onboarding/contractor.feature#L37)  
**Labels:** none proposed (repository labels unavailable)  
**Milestone:** none  
**Assignee:** unassigned  
**Prerequisites:** ATDD-060

**Exact Gherkin line**

> `And the engagement's work state and start date are recorded`

**Every scenario that uses this line**

- **ONBOARDING-002 — Start United States contractor onboarding for a pre-approved organization**, step 4: [`e2e/features/onboarding/contractor.feature:37`](../../e2e/features/onboarding/contractor.feature#L37)

**Agent task**

Make only this exact Gherkin line executable and satisfy the behavior or setup it expresses. For a Given, provide reusable scenario setup through builders/fixtures. For a When/Then/And, implement the smallest behavior that makes the line true. Do not implement later lines under this issue. Keep the linked full scenario context and follow Wyatt architecture rules.

**Acceptance**

- Given all earlier lines in each linked scenario are accepted, when the checkpoint runs through `And the engagement's work state and start date are recorded`, then this line passes in every listed scenario context.
- The checkpoint evidence names the scenario IDs, target line, and command/run.
- All previously accepted checkpoints remain green.
- If this is the final line of a linked scenario, the original full scenario passes.

**Follow-up agent acceptance and handoff**

A different agent independently runs every linked checkpoint and reviews that the implementation matches this one line and preserves prior accepted behavior. The reviewer posts either `Accepted — <next issue ID> is ready` with evidence, or `Changes requested` with specific failures. The implementing agent does not self-accept. The next issue must not start until the follow-up agent accepts this issue.

**Depends on:** `ATDD-060`

---

### ATDD-062 — ONBOARDING-002: When the contractor starts onboarding

**Source:** [`e2e/features/onboarding/contractor.feature:38`](../../e2e/features/onboarding/contractor.feature#L38)  
**Labels:** none proposed (repository labels unavailable)  
**Milestone:** none  
**Assignee:** unassigned  
**Prerequisites:** ATDD-061

**Exact Gherkin line**

> `When the contractor starts onboarding`

**Every scenario that uses this line**

- **ONBOARDING-002 — Start United States contractor onboarding for a pre-approved organization**, step 5: [`e2e/features/onboarding/contractor.feature:38`](../../e2e/features/onboarding/contractor.feature#L38)

**Agent task**

Make only this exact Gherkin line executable and satisfy the behavior or setup it expresses. For a Given, provide reusable scenario setup through builders/fixtures. For a When/Then/And, implement the smallest behavior that makes the line true. Do not implement later lines under this issue. Keep the linked full scenario context and follow Wyatt architecture rules.

**Acceptance**

- Given all earlier lines in each linked scenario are accepted, when the checkpoint runs through `When the contractor starts onboarding`, then this line passes in every listed scenario context.
- The checkpoint evidence names the scenario IDs, target line, and command/run.
- All previously accepted checkpoints remain green.
- If this is the final line of a linked scenario, the original full scenario passes.

**Follow-up agent acceptance and handoff**

A different agent independently runs every linked checkpoint and reviews that the implementation matches this one line and preserves prior accepted behavior. The reviewer posts either `Accepted — <next issue ID> is ready` with evidence, or `Changes requested` with specific failures. The implementing agent does not self-accept. The next issue must not start until the follow-up agent accepts this issue.

**Depends on:** `ATDD-061`

---

### ATDD-063 — ONBOARDING-002: Then Wyatt creates a pending contractor onboarding record

**Source:** [`e2e/features/onboarding/contractor.feature:39`](../../e2e/features/onboarding/contractor.feature#L39)  
**Labels:** none proposed (repository labels unavailable)  
**Milestone:** none  
**Assignee:** unassigned  
**Prerequisites:** ATDD-062

**Exact Gherkin line**

> `Then Wyatt creates a pending contractor onboarding record`

**Every scenario that uses this line**

- **ONBOARDING-002 — Start United States contractor onboarding for a pre-approved organization**, step 6: [`e2e/features/onboarding/contractor.feature:39`](../../e2e/features/onboarding/contractor.feature#L39)

**Agent task**

Make only this exact Gherkin line executable and satisfy the behavior or setup it expresses. For a Given, provide reusable scenario setup through builders/fixtures. For a When/Then/And, implement the smallest behavior that makes the line true. Do not implement later lines under this issue. Keep the linked full scenario context and follow Wyatt architecture rules.

**Acceptance**

- Given all earlier lines in each linked scenario are accepted, when the checkpoint runs through `Then Wyatt creates a pending contractor onboarding record`, then this line passes in every listed scenario context.
- The checkpoint evidence names the scenario IDs, target line, and command/run.
- All previously accepted checkpoints remain green.
- If this is the final line of a linked scenario, the original full scenario passes.

**Follow-up agent acceptance and handoff**

A different agent independently runs every linked checkpoint and reviews that the implementation matches this one line and preserves prior accepted behavior. The reviewer posts either `Accepted — <next issue ID> is ready` with evidence, or `Changes requested` with specific failures. The implementing agent does not self-accept. The next issue must not start until the follow-up agent accepts this issue.

**Depends on:** `ATDD-062`

---

### ATDD-064 — ONBOARDING-002: And Wyatt shows the applicable engagement, tax, and reporting tasks with their owner and status

**Source:** [`e2e/features/onboarding/contractor.feature:40`](../../e2e/features/onboarding/contractor.feature#L40)  
**Labels:** none proposed (repository labels unavailable)  
**Milestone:** none  
**Assignee:** unassigned  
**Prerequisites:** ATDD-063

**Exact Gherkin line**

> `And Wyatt shows the applicable engagement, tax, and reporting tasks with their owner and status`

**Every scenario that uses this line**

- **ONBOARDING-002 — Start United States contractor onboarding for a pre-approved organization**, step 7: [`e2e/features/onboarding/contractor.feature:40`](../../e2e/features/onboarding/contractor.feature#L40)

**Agent task**

Make only this exact Gherkin line executable and satisfy the behavior or setup it expresses. For a Given, provide reusable scenario setup through builders/fixtures. For a When/Then/And, implement the smallest behavior that makes the line true. Do not implement later lines under this issue. Keep the linked full scenario context and follow Wyatt architecture rules.

**Acceptance**

- Given all earlier lines in each linked scenario are accepted, when the checkpoint runs through `And Wyatt shows the applicable engagement, tax, and reporting tasks with their owner and status`, then this line passes in every listed scenario context.
- The checkpoint evidence names the scenario IDs, target line, and command/run.
- All previously accepted checkpoints remain green.
- If this is the final line of a linked scenario, the original full scenario passes.

**Follow-up agent acceptance and handoff**

A different agent independently runs every linked checkpoint and reviews that the implementation matches this one line and preserves prior accepted behavior. The reviewer posts either `Accepted — <next issue ID> is ready` with evidence, or `Changes requested` with specific failures. The implementing agent does not self-accept. The next issue must not start until the follow-up agent accepts this issue.

**Depends on:** `ATDD-063`

---

### ATDD-065 — ONBOARDING-002: And Wyatt explains why each sensitive field or document is requested

**Source:** [`e2e/features/onboarding/contractor.feature:41`](../../e2e/features/onboarding/contractor.feature#L41)  
**Labels:** none proposed (repository labels unavailable)  
**Milestone:** none  
**Assignee:** unassigned  
**Prerequisites:** ATDD-064

**Exact Gherkin line**

> `And Wyatt explains why each sensitive field or document is requested`

**Every scenario that uses this line**

- **ONBOARDING-002 — Start United States contractor onboarding for a pre-approved organization**, step 8: [`e2e/features/onboarding/contractor.feature:41`](../../e2e/features/onboarding/contractor.feature#L41)

**Agent task**

Make only this exact Gherkin line executable and satisfy the behavior or setup it expresses. For a Given, provide reusable scenario setup through builders/fixtures. For a When/Then/And, implement the smallest behavior that makes the line true. Do not implement later lines under this issue. Keep the linked full scenario context and follow Wyatt architecture rules.

**Acceptance**

- Given all earlier lines in each linked scenario are accepted, when the checkpoint runs through `And Wyatt explains why each sensitive field or document is requested`, then this line passes in every listed scenario context.
- The checkpoint evidence names the scenario IDs, target line, and command/run.
- All previously accepted checkpoints remain green.
- If this is the final line of a linked scenario, the original full scenario passes.

**Follow-up agent acceptance and handoff**

A different agent independently runs every linked checkpoint and reviews that the implementation matches this one line and preserves prior accepted behavior. The reviewer posts either `Accepted — <next issue ID> is ready` with evidence, or `Changes requested` with specific failures. The implementing agent does not self-accept. The next issue must not start until the follow-up agent accepts this issue.

**Depends on:** `ATDD-064`

---

### ATDD-066 — ONBOARDING-002: And the organization retains responsibility for the worker-classification decision

**Source:** [`e2e/features/onboarding/contractor.feature:42`](../../e2e/features/onboarding/contractor.feature#L42)  
**Labels:** none proposed (repository labels unavailable)  
**Milestone:** none  
**Assignee:** unassigned  
**Prerequisites:** ATDD-065

**Exact Gherkin line**

> `And the organization retains responsibility for the worker-classification decision`

**Every scenario that uses this line**

- **ONBOARDING-002 — Start United States contractor onboarding for a pre-approved organization**, step 9: [`e2e/features/onboarding/contractor.feature:42`](../../e2e/features/onboarding/contractor.feature#L42)

**Agent task**

Make only this exact Gherkin line executable and satisfy the behavior or setup it expresses. For a Given, provide reusable scenario setup through builders/fixtures. For a When/Then/And, implement the smallest behavior that makes the line true. Do not implement later lines under this issue. Keep the linked full scenario context and follow Wyatt architecture rules.

**Acceptance**

- Given all earlier lines in each linked scenario are accepted, when the checkpoint runs through `And the organization retains responsibility for the worker-classification decision`, then this line passes in every listed scenario context.
- The checkpoint evidence names the scenario IDs, target line, and command/run.
- All previously accepted checkpoints remain green.
- If this is the final line of a linked scenario, the original full scenario passes.

**Follow-up agent acceptance and handoff**

A different agent independently runs every linked checkpoint and reviews that the implementation matches this one line and preserves prior accepted behavior. The reviewer posts either `Accepted — <next issue ID> is ready` with evidence, or `Changes requested` with specific failures. The implementing agent does not self-accept. The next issue must not start until the follow-up agent accepts this issue.

**Depends on:** `ATDD-065`

---

### ATDD-067 — AUTH-004: When I decline authorization or cancel the provider flow

**Source:** [`e2e/features/login.feature:32`](../../e2e/features/login.feature#L32)  
**Labels:** none proposed (repository labels unavailable)  
**Milestone:** none  
**Assignee:** unassigned  
**Prerequisites:** ATDD-024

**Exact Gherkin line**

> `When I decline authorization or cancel the provider flow`

**Every scenario that uses this line**

- **AUTH-004 — Provider sign-in is declined or cancelled**, step 2: [`e2e/features/login.feature:32`](../../e2e/features/login.feature#L32)

**Agent task**

Make only this exact Gherkin line executable and satisfy the behavior or setup it expresses. For a Given, provide reusable scenario setup through builders/fixtures. For a When/Then/And, implement the smallest behavior that makes the line true. Do not implement later lines under this issue. Keep the linked full scenario context and follow Wyatt architecture rules.

**Acceptance**

- Given all earlier lines in each linked scenario are accepted, when the checkpoint runs through `When I decline authorization or cancel the provider flow`, then this line passes in every listed scenario context.
- The checkpoint evidence names the scenario IDs, target line, and command/run.
- All previously accepted checkpoints remain green.
- If this is the final line of a linked scenario, the original full scenario passes.

**Follow-up agent acceptance and handoff**

A different agent independently runs every linked checkpoint and reviews that the implementation matches this one line and preserves prior accepted behavior. The reviewer posts either `Accepted — <next issue ID> is ready` with evidence, or `Changes requested` with specific failures. The implementing agent does not self-accept. The next issue must not start until the follow-up agent accepts this issue.

**Depends on:** `ATDD-024`

---

### ATDD-068 — AUTH-005: When the provider returns an error or the callback cannot be validated

**Source:** [`e2e/features/login.feature:39`](../../e2e/features/login.feature#L39)  
**Labels:** none proposed (repository labels unavailable)  
**Milestone:** none  
**Assignee:** unassigned  
**Prerequisites:** ATDD-024

**Exact Gherkin line**

> `When the provider returns an error or the callback cannot be validated`

**Every scenario that uses this line**

- **AUTH-005 — Provider sign-in cannot be completed**, step 2: [`e2e/features/login.feature:39`](../../e2e/features/login.feature#L39)

**Agent task**

Make only this exact Gherkin line executable and satisfy the behavior or setup it expresses. For a Given, provide reusable scenario setup through builders/fixtures. For a When/Then/And, implement the smallest behavior that makes the line true. Do not implement later lines under this issue. Keep the linked full scenario context and follow Wyatt architecture rules.

**Acceptance**

- Given all earlier lines in each linked scenario are accepted, when the checkpoint runs through `When the provider returns an error or the callback cannot be validated`, then this line passes in every listed scenario context.
- The checkpoint evidence names the scenario IDs, target line, and command/run.
- All previously accepted checkpoints remain green.
- If this is the final line of a linked scenario, the original full scenario passes.

**Follow-up agent acceptance and handoff**

A different agent independently runs every linked checkpoint and reviews that the implementation matches this one line and preserves prior accepted behavior. The reviewer posts either `Accepted — <next issue ID> is ready` with evidence, or `Changes requested` with specific failures. The implementing agent does not self-accept. The next issue must not start until the follow-up agent accepts this issue.

**Depends on:** `ATDD-024`

---

### ATDD-069 — AUTH-004: Then I do not gain a signed-in session

**Source:** [`e2e/features/login.feature:33`](../../e2e/features/login.feature#L33)  
**Labels:** none proposed (repository labels unavailable)  
**Milestone:** none  
**Assignee:** unassigned  
**Prerequisites:** ATDD-067, ATDD-068

**Exact Gherkin line**

> `Then I do not gain a signed-in session`

**Every scenario that uses this line**

- **AUTH-004 — Provider sign-in is declined or cancelled**, step 3: [`e2e/features/login.feature:33`](../../e2e/features/login.feature#L33)
- **AUTH-005 — Provider sign-in cannot be completed**, step 3: [`e2e/features/login.feature:40`](../../e2e/features/login.feature#L40)

**Agent task**

Make only this exact Gherkin line executable and satisfy the behavior or setup it expresses. For a Given, provide reusable scenario setup through builders/fixtures. For a When/Then/And, implement the smallest behavior that makes the line true. Do not implement later lines under this issue. Keep the linked full scenario context and follow Wyatt architecture rules.

**Acceptance**

- Given all earlier lines in each linked scenario are accepted, when the checkpoint runs through `Then I do not gain a signed-in session`, then this line passes in every listed scenario context.
- The checkpoint evidence names the scenario IDs, target line, and command/run.
- All previously accepted checkpoints remain green.
- If this is the final line of a linked scenario, the original full scenario passes.

**Follow-up agent acceptance and handoff**

A different agent independently runs every linked checkpoint and reviews that the implementation matches this one line and preserves prior accepted behavior. The reviewer posts either `Accepted — <next issue ID> is ready` with evidence, or `Changes requested` with specific failures. The implementing agent does not self-accept. The next issue must not start until the follow-up agent accepts this issue.

**Depends on:** `ATDD-067`, `ATDD-068`

---

### ATDD-070 — AUTH-004: And I see a clear way to try again

**Source:** [`e2e/features/login.feature:34`](../../e2e/features/login.feature#L34)  
**Labels:** none proposed (repository labels unavailable)  
**Milestone:** none  
**Assignee:** unassigned  
**Prerequisites:** ATDD-069

**Exact Gherkin line**

> `And I see a clear way to try again`

**Every scenario that uses this line**

- **AUTH-004 — Provider sign-in is declined or cancelled**, step 4: [`e2e/features/login.feature:34`](../../e2e/features/login.feature#L34)

**Agent task**

Make only this exact Gherkin line executable and satisfy the behavior or setup it expresses. For a Given, provide reusable scenario setup through builders/fixtures. For a When/Then/And, implement the smallest behavior that makes the line true. Do not implement later lines under this issue. Keep the linked full scenario context and follow Wyatt architecture rules.

**Acceptance**

- Given all earlier lines in each linked scenario are accepted, when the checkpoint runs through `And I see a clear way to try again`, then this line passes in every listed scenario context.
- The checkpoint evidence names the scenario IDs, target line, and command/run.
- All previously accepted checkpoints remain green.
- If this is the final line of a linked scenario, the original full scenario passes.

**Follow-up agent acceptance and handoff**

A different agent independently runs every linked checkpoint and reviews that the implementation matches this one line and preserves prior accepted behavior. The reviewer posts either `Accepted — <next issue ID> is ready` with evidence, or `Changes requested` with specific failures. The implementing agent does not self-accept. The next issue must not start until the follow-up agent accepts this issue.

**Depends on:** `ATDD-069`

---

### ATDD-071 — AUTH-005: And I see a recoverable sign-in error without secrets or provider tokens

**Source:** [`e2e/features/login.feature:41`](../../e2e/features/login.feature#L41)  
**Labels:** none proposed (repository labels unavailable)  
**Milestone:** none  
**Assignee:** unassigned  
**Prerequisites:** ATDD-069

**Exact Gherkin line**

> `And I see a recoverable sign-in error without secrets or provider tokens`

**Every scenario that uses this line**

- **AUTH-005 — Provider sign-in cannot be completed**, step 4: [`e2e/features/login.feature:41`](../../e2e/features/login.feature#L41)

**Agent task**

Make only this exact Gherkin line executable and satisfy the behavior or setup it expresses. For a Given, provide reusable scenario setup through builders/fixtures. For a When/Then/And, implement the smallest behavior that makes the line true. Do not implement later lines under this issue. Keep the linked full scenario context and follow Wyatt architecture rules.

**Acceptance**

- Given all earlier lines in each linked scenario are accepted, when the checkpoint runs through `And I see a recoverable sign-in error without secrets or provider tokens`, then this line passes in every listed scenario context.
- The checkpoint evidence names the scenario IDs, target line, and command/run.
- All previously accepted checkpoints remain green.
- If this is the final line of a linked scenario, the original full scenario passes.

**Follow-up agent acceptance and handoff**

A different agent independently runs every linked checkpoint and reviews that the implementation matches this one line and preserves prior accepted behavior. The reviewer posts either `Accepted — <next issue ID> is ready` with evidence, or `Changes requested` with specific failures. The implementing agent does not self-accept. The next issue must not start until the follow-up agent accepts this issue.

**Depends on:** `ATDD-069`

---

### ATDD-072 — AUTH-007: Given I started sign-in from an organization-specific Wyatt host

**Source:** [`e2e/features/login.feature:51`](../../e2e/features/login.feature#L51)  
**Labels:** none proposed (repository labels unavailable)  
**Milestone:** none  
**Assignee:** unassigned  
**Prerequisites:** ATDD-000

**Exact Gherkin line**

> `Given I started sign-in from an organization-specific Wyatt host`

**Every scenario that uses this line**

- **AUTH-007 — Reject a signed-in identity for another organization**, step 1: [`e2e/features/login.feature:51`](../../e2e/features/login.feature#L51)

**Agent task**

Make only this exact Gherkin line executable and satisfy the behavior or setup it expresses. For a Given, provide reusable scenario setup through builders/fixtures. For a When/Then/And, implement the smallest behavior that makes the line true. Do not implement later lines under this issue. Keep the linked full scenario context and follow Wyatt architecture rules.

**Acceptance**

- Given all earlier lines in each linked scenario are accepted, when the checkpoint runs through `Given I started sign-in from an organization-specific Wyatt host`, then this line passes in every listed scenario context.
- The checkpoint evidence names the scenario IDs, target line, and command/run.
- All previously accepted checkpoints remain green.
- If this is the final line of a linked scenario, the original full scenario passes.

**Follow-up agent acceptance and handoff**

A different agent independently runs every linked checkpoint and reviews that the implementation matches this one line and preserves prior accepted behavior. The reviewer posts either `Accepted — <next issue ID> is ready` with evidence, or `Changes requested` with specific failures. The implementing agent does not self-accept. The next issue must not start until the follow-up agent accepts this issue.

**Depends on:** `ATDD-000`

---

### ATDD-073 — AUTH-007: When the returned identity is bound to a different organization

**Source:** [`e2e/features/login.feature:52`](../../e2e/features/login.feature#L52)  
**Labels:** none proposed (repository labels unavailable)  
**Milestone:** none  
**Assignee:** unassigned  
**Prerequisites:** ATDD-072

**Exact Gherkin line**

> `When the returned identity is bound to a different organization`

**Every scenario that uses this line**

- **AUTH-007 — Reject a signed-in identity for another organization**, step 2: [`e2e/features/login.feature:52`](../../e2e/features/login.feature#L52)

**Agent task**

Make only this exact Gherkin line executable and satisfy the behavior or setup it expresses. For a Given, provide reusable scenario setup through builders/fixtures. For a When/Then/And, implement the smallest behavior that makes the line true. Do not implement later lines under this issue. Keep the linked full scenario context and follow Wyatt architecture rules.

**Acceptance**

- Given all earlier lines in each linked scenario are accepted, when the checkpoint runs through `When the returned identity is bound to a different organization`, then this line passes in every listed scenario context.
- The checkpoint evidence names the scenario IDs, target line, and command/run.
- All previously accepted checkpoints remain green.
- If this is the final line of a linked scenario, the original full scenario passes.

**Follow-up agent acceptance and handoff**

A different agent independently runs every linked checkpoint and reviews that the implementation matches this one line and preserves prior accepted behavior. The reviewer posts either `Accepted — <next issue ID> is ready` with evidence, or `Changes requested` with specific failures. The implementing agent does not self-accept. The next issue must not start until the follow-up agent accepts this issue.

**Depends on:** `ATDD-072`

---

### ATDD-074 — AUTH-007: Then Wyatt rejects the session for this host

**Source:** [`e2e/features/login.feature:53`](../../e2e/features/login.feature#L53)  
**Labels:** none proposed (repository labels unavailable)  
**Milestone:** none  
**Assignee:** unassigned  
**Prerequisites:** ATDD-073

**Exact Gherkin line**

> `Then Wyatt rejects the session for this host`

**Every scenario that uses this line**

- **AUTH-007 — Reject a signed-in identity for another organization**, step 3: [`e2e/features/login.feature:53`](../../e2e/features/login.feature#L53)

**Agent task**

Make only this exact Gherkin line executable and satisfy the behavior or setup it expresses. For a Given, provide reusable scenario setup through builders/fixtures. For a When/Then/And, implement the smallest behavior that makes the line true. Do not implement later lines under this issue. Keep the linked full scenario context and follow Wyatt architecture rules.

**Acceptance**

- Given all earlier lines in each linked scenario are accepted, when the checkpoint runs through `Then Wyatt rejects the session for this host`, then this line passes in every listed scenario context.
- The checkpoint evidence names the scenario IDs, target line, and command/run.
- All previously accepted checkpoints remain green.
- If this is the final line of a linked scenario, the original full scenario passes.

**Follow-up agent acceptance and handoff**

A different agent independently runs every linked checkpoint and reviews that the implementation matches this one line and preserves prior accepted behavior. The reviewer posts either `Accepted — <next issue ID> is ready` with evidence, or `Changes requested` with specific failures. The implementing agent does not self-accept. The next issue must not start until the follow-up agent accepts this issue.

**Depends on:** `ATDD-073`

---

### ATDD-075 — AUTH-007: And I see a sign-in error that does not disclose another organization's information

**Source:** [`e2e/features/login.feature:54`](../../e2e/features/login.feature#L54)  
**Labels:** none proposed (repository labels unavailable)  
**Milestone:** none  
**Assignee:** unassigned  
**Prerequisites:** ATDD-074

**Exact Gherkin line**

> `And I see a sign-in error that does not disclose another organization's information`

**Every scenario that uses this line**

- **AUTH-007 — Reject a signed-in identity for another organization**, step 4: [`e2e/features/login.feature:54`](../../e2e/features/login.feature#L54)

**Agent task**

Make only this exact Gherkin line executable and satisfy the behavior or setup it expresses. For a Given, provide reusable scenario setup through builders/fixtures. For a When/Then/And, implement the smallest behavior that makes the line true. Do not implement later lines under this issue. Keep the linked full scenario context and follow Wyatt architecture rules.

**Acceptance**

- Given all earlier lines in each linked scenario are accepted, when the checkpoint runs through `And I see a sign-in error that does not disclose another organization's information`, then this line passes in every listed scenario context.
- The checkpoint evidence names the scenario IDs, target line, and command/run.
- All previously accepted checkpoints remain green.
- If this is the final line of a linked scenario, the original full scenario passes.

**Follow-up agent acceptance and handoff**

A different agent independently runs every linked checkpoint and reviews that the implementation matches this one line and preserves prior accepted behavior. The reviewer posts either `Accepted — <next issue ID> is ready` with evidence, or `Changes requested` with specific failures. The implementing agent does not self-accept. The next issue must not start until the follow-up agent accepts this issue.

**Depends on:** `ATDD-074`

---

## Full-scenario final-verification issues (13)

Create one scenario issue for each row below. Each issue is the final completion gate for its scenario and links the line issues that implement its steps. Do not close it until the original full scenario passes in its intended BDD project and the step-definition review passes. The canonical feature file is the source of truth for the complete step list; the linked source location captures every current Given/When/Then line without maintaining a copied, drift-prone duplicate.

### Required final-verification acceptance criteria

Apply these criteria to **each** of the 13 scenario issues:

- Every Given/When/Then/And/But line in the linked canonical scenario has an implementation and executes in order; there are no undefined or pending steps, skipped scenario runs, or weakened assertions.
- The original complete scenario passes in its intended project (service for domain behavior; UI for browser behavior). Keep the passing command/run evidence in the issue.
- Step definitions do not use fixed sleeps such as `waitForTimeout`, `sleep`, or arbitrary timer delays. Any synchronization waits for a specific observable condition using Playwright's locator/assertion auto-waiting or an explicit service-level condition.
- UI steps use user-facing behavior and resilient locators; they do not depend on fragile DOM structure, CSS implementation details, or arbitrary positional selectors when role/label/text locators are available.
- Service steps stay in-process and use `createWyatt()` plus builders/commands for setup; they do not reach through UI code or insert tenant data directly. UI/browser steps are limited to behavior that must be checked in a browser.
- Step definitions contain no broad catch-and-ignore behavior, hidden retries that mask a failure, cross-scenario mutable state, production secrets, or direct dependencies on live identity-provider/email services. Use the approved deterministic provider and delivery adapters.
- Each step definition expresses the Gherkin behavior, keeps the step text implementation-neutral, and reuses a shared definition when the same line appears in multiple scenarios.
- A separate follow-up agent reviews the full scenario run and step-definition quality, then accepts the scenario issue with evidence. That acceptance completes the scenario handoff.

Condition-based waits are allowed when they observe the state the user needs to see; the prohibition is on fixed or arbitrary delays that guess when the state will be ready.

### Scenario issues

| Issue ID | GitHub issue title | Canonical scenario | Depends on |
|---|---|---|---|
| SCEN-001 | `SCEN-001 — Final verification: Confirm the contracting business before contractor onboarding proceeds` | [ONBOARDING-001](../../e2e/features/onboarding/contractor.feature#L10) | All ATDD step issues referencing ONBOARDING-001 |
| SCEN-002 | `SCEN-002 — Final verification: Invite a contractor to begin onboarding` | [ONBOARDING-003](../../e2e/features/onboarding/contractor.feature#L20) | All ATDD step issues referencing ONBOARDING-003 |
| SCEN-003 | `SCEN-003 — Final verification: Open the login route` | [AUTH-001](../../e2e/features/login.feature#L8) | All ATDD step issues referencing AUTH-001 |
| SCEN-004 | `SCEN-004 — Final verification: Start sign-in with a configured provider` | [AUTH-002](../../e2e/features/login.feature#L15) | All ATDD step issues referencing AUTH-002 |
| SCEN-005 | `SCEN-005 — Final verification: Return from a successful provider sign-in` | [AUTH-003](../../e2e/features/login.feature#L22) | All ATDD step issues referencing AUTH-003 |
| SCEN-006 | `SCEN-006 — Final verification: Create a Wyatt account with a social provider` | [AUTH-012](../../e2e/features/login.feature#L88) | All ATDD step issues referencing AUTH-012 |
| SCEN-007 | `SCEN-007 — Final verification: Verify a contact email before joining an organization` | [AUTH-018](../../e2e/features/login.feature#L157) | All ATDD step issues referencing AUTH-018; resolve the MVP scope overlap first |
| SCEN-008 | `SCEN-008 — Final verification: Continue from a contractor invitation into the invited organization's onboarding` | [AUTH-020](../../e2e/features/login.feature#L132) | All ATDD step issues referencing AUTH-020 |
| SCEN-009 | `SCEN-009 — Final verification: Keep organization access blocked when my verified email does not match the contractor invitation` | [AUTH-021](../../e2e/features/login.feature#L147) | All ATDD step issues referencing AUTH-021 |
| SCEN-010 | `SCEN-010 — Final verification: Start United States contractor onboarding for a pre-approved organization` | [ONBOARDING-002](../../e2e/features/onboarding/contractor.feature#L32) | All ATDD step issues referencing ONBOARDING-002; resolve task catalog gate first |
| SCEN-011 | `SCEN-011 — Final verification: Provider sign-in is declined or cancelled` | [AUTH-004](../../e2e/features/login.feature#L30) | All ATDD step issues referencing AUTH-004 |
| SCEN-012 | `SCEN-012 — Final verification: Provider sign-in cannot be completed` | [AUTH-005](../../e2e/features/login.feature#L37) | All ATDD step issues referencing AUTH-005 |
| SCEN-013 | `SCEN-013 — Final verification: Reject a signed-in identity for another organization` | [AUTH-007](../../e2e/features/login.feature#L50) | All ATDD step issues referencing AUTH-007 |

### Scenario issue body template

Use this body for each SCEN issue, replacing the ID, scenario title, feature link, and linked ATDD issue numbers after GitHub creation:

```md
## Goal
Complete and independently verify the full `<scenario ID>` behavior from the canonical Gherkin scenario.

## Canonical scenario
`<feature path>#<scenario line>` — `<scenario title>`

## Acceptance criteria
- Every Gherkin step in the canonical scenario is implemented and passes in sequence.
- The full scenario runs in its intended BDD project with no undefined steps, pending steps, skipped run, or weakened assertion.
- The run evidence and command are attached to this issue.
- A separate follow-up agent reviews the full run and all touched step definitions using the quality checklist below.
- No fixed sleeps, `waitForTimeout`, or arbitrary timer delays are used. Synchronization waits for a named observable condition.
- UI steps use resilient, user-facing locators and observable assertions; service steps use the in-process service boundary and supported builders/commands.
- No broad catch-and-ignore, hidden retry, mutable cross-test state, direct tenant-row setup, live provider/email dependency, or secret is introduced in step definitions.
- The follow-up agent posts `Accepted — scenario complete` with the successful run and review evidence, or requests a specific correction.

## Related step issues
<linked ATDD issue numbers>

## Handoff
Only the follow-up agent closes this issue after acceptance. Its acceptance is the final handoff for this scenario.
```

## Creation metadata

- Repository: `b-koop/wyatt`, from local Git remote.
- Issues if approved: 1 checkpoint prerequisite + 75 distinct step-line issues + 13 full-scenario final-verification issues (89 total).
- Labels, milestone, and assignees: none pending repository inspection.
- Cross-issue prerequisites and scenario completion links use draft IDs; replace them with GitHub issue-number links during sequential creation.
- The ticket-building-system skill requires the complete draft and metadata to be reviewed before externally visible issue creation. GitHub access also needs to be restored.
