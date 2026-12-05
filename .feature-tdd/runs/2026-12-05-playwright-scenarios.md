# Wyatt Playwright scenario inventory

Snapshot for work commit `f464e26`. Service results are from two consecutive local runs with retries disabled. Browser results are from the prior [hosted Playwright run](https://github.com/nivoset/wyatt/actions/runs/47537048659). Scenario Outline examples are listed individually.

## Service · 348 cases

296 passed twice, 13 draft, 39 placeholder.

### benefits-and-retirement/employee.feature

- [Review choices during an enrollment period](../../e2e/features/benefits-and-retirement/employee.feature#L8) — Passed twice
- [Submit a timely valid election](../../e2e/features/benefits-and-retirement/employee.feature#L16) — Passed twice
- [Submit an election after the deadline](../../e2e/features/benefits-and-retirement/employee.feature#L24) — Passed twice
- [Report a qualifying life event](../../e2e/features/benefits-and-retirement/employee.feature#L31) — Passed twice
- [Provide dependent eligibility evidence](../../e2e/features/benefits-and-retirement/employee.feature#L39) — Passed twice
- [Correct an incomplete or invalid election](../../e2e/features/benefits-and-retirement/employee.feature#L47) — Passed twice
- [Change a U.S. retirement salary deferral](../../e2e/features/benefits-and-retirement/employee.feature#L55) — Passed twice
- [Access only personal benefit information](../../e2e/features/benefits-and-retirement/employee.feature#L63) — Passed twice

### benefits-and-retirement/payroll.feature

- [Apply an approved benefit deduction instruction](../../e2e/features/benefits-and-retirement/payroll.feature#L8) — Passed twice
- [Deposit U.S. retirement salary deferrals](../../e2e/features/benefits-and-retirement/payroll.feature#L16) — Passed twice
- [Resolve a missing or mismatched retirement contribution](../../e2e/features/benefits-and-retirement/payroll.feature#L24) — Passed twice
- [Hold an instruction with an invalid effective date](../../e2e/features/benefits-and-retirement/payroll.feature#L32) — Passed twice

### benefits-and-retirement/people-ops.feature

- [Review eligibility for a benefit event](../../e2e/features/benefits-and-retirement/people-ops.feature#L8) — Passed twice
- [Notify an employee of a benefit election deadline](../../e2e/features/benefits-and-retirement/people-ops.feature#L16) — Passed twice
- [Review dependent evidence](../../e2e/features/benefits-and-retirement/people-ops.feature#L24) — Passed twice
- [Correct a disputed election record](../../e2e/features/benefits-and-retirement/people-ops.feature#L32) — Passed twice
- [Reconcile benefit deduction instructions with payroll](../../e2e/features/benefits-and-retirement/people-ops.feature#L40) — Passed twice
- [Reject an unauthorized change to plan terms](../../e2e/features/benefits-and-retirement/people-ops.feature#L48) — Passed twice
- [Review U.S. health plan coverage after employment ends](../../e2e/features/benefits-and-retirement/people-ops.feature#L56) — Passed twice
- [Restrict access to sensitive benefit evidence](../../e2e/features/benefits-and-retirement/people-ops.feature#L64) — Passed twice

### contracts/admin.feature

- [Review an employee agreement's progress](../../e2e/features/contracts/admin.feature#L6) — Passed twice
- [Check whether an approval policy applies](../../e2e/features/contracts/admin.feature#L13) — Passed twice
- [Review a proposed employee agreement correction](../../e2e/features/contracts/admin.feature#L20) — Passed twice
- [Review an agreement before renewal](../../e2e/features/contracts/admin.feature#L27) — Passed twice
- [Record a proposed agreement termination](../../e2e/features/contracts/admin.feature#L34) — Passed twice
- [Limit agreement access to an authorized administrator](../../e2e/features/contracts/admin.feature#L41) — Passed twice
- [Review an agreement subject to a retention limit](../../e2e/features/contracts/admin.feature#L48) — Passed twice

### contracts/contractor.feature

- [Prepare a contractor agreement for review](../../e2e/features/contracts/contractor.feature#L6) — Passed twice
- [Review proposed contractor terms](../../e2e/features/contracts/contractor.feature#L13) — Passed twice
- [Propose a change to contractor terms](../../e2e/features/contracts/contractor.feature#L20) — Passed twice
- [Review conflicting contractor amendments](../../e2e/features/contracts/contractor.feature#L27) — Passed twice
- [Review a proposed contractor renewal](../../e2e/features/contracts/contractor.feature#L34) — Passed twice
- [Review notice ending a contractor engagement](../../e2e/features/contracts/contractor.feature#L41) — Passed twice

### contracts/employee.feature

- [Prepare an employee agreement for review](../../e2e/features/contracts/employee.feature#L6) — Passed twice
- [Review an employee agreement before signing](../../e2e/features/contracts/employee.feature#L13) — Passed twice
- [Correct an employee agreement after a location change](../../e2e/features/contracts/employee.feature#L20) — Passed twice
- [Send the approved version to the named employee](../../e2e/features/contracts/employee.feature#L27) — Passed twice
- [Complete an employee agreement signature](../../e2e/features/contracts/employee.feature#L34) — Passed twice
- [Decline an employee agreement](../../e2e/features/contracts/employee.feature#L41) — Passed twice
- [Report a failed electronic signature](../../e2e/features/contracts/employee.feature#L48) — Passed twice
- [Identify an expired offer](../../e2e/features/contracts/employee.feature#L55) — Passed twice
- [Review a proposed employee amendment](../../e2e/features/contracts/employee.feature#L62) — Passed twice
- [Check the written statement duty for an employee in Great Britain](../../e2e/features/contracts/employee.feature#L69) — Passed twice

### employee-service-relations/employee.feature

- [Ask a routine workplace policy question](../../e2e/features/employee-service-relations/employee.feature#L9) — Passed twice
- [Raise a concern outside the manager's chain](../../e2e/features/employee-service-relations/employee.feature#L18) — Passed twice
- [Submit a grievance with the information available](../../e2e/features/employee-service-relations/employee.feature#L26) — Passed twice
- [Add evidence after raising a concern](../../e2e/features/employee-service-relations/employee.feature#L34) — Passed twice
- [Report possible retaliation after raising a concern](../../e2e/features/employee-service-relations/employee.feature#L42) — Passed twice
- [Ask to bring a companion to a grievance meeting](../../e2e/features/employee-service-relations/employee.feature#L50) — Passed twice
- [Request an accessible way to report](../../e2e/features/employee-service-relations/employee.feature#L58) — Passed twice

### employee-service-relations/manager.feature

- [Route a concern about another manager](../../e2e/features/employee-service-relations/manager.feature#L9) — Passed twice
- [Escalate an urgent safety concern](../../e2e/features/employee-service-relations/manager.feature#L17) — Passed twice
- [Set a realistic expectation about confidentiality](../../e2e/features/employee-service-relations/manager.feature#L25) — Passed twice

### employee-service-relations/people-operations.feature

- [Resolve a routine workplace policy question](../../e2e/features/employee-service-relations/people-operations.feature#L9) — Passed twice
- [Acknowledge a received concern](../../e2e/features/employee-service-relations/people-operations.feature#L17) — Passed twice
- [Reassign a case after a conflict is disclosed](../../e2e/features/employee-service-relations/people-operations.feature#L25) — Passed twice
- [Continue assessment when evidence is incomplete](../../e2e/features/employee-service-relations/people-operations.feature#L33) — Passed twice
- [Escalate a concern that indicates immediate risk](../../e2e/features/employee-service-relations/people-operations.feature#L41) — Passed twice
- [Explain a delay in a complex investigation](../../e2e/features/employee-service-relations/people-operations.feature#L49) — Passed twice
- [Communicate a grievance outcome without exposing another person's private sanction](../../e2e/features/employee-service-relations/people-operations.feature#L57) — Passed twice
- [Assign an appeal to an uninvolved decision maker](../../e2e/features/employee-service-relations/people-operations.feature#L65) — Passed twice
- [Preserve records after a relevant charge is filed](../../e2e/features/employee-service-relations/people-operations.feature#L73) — Passed twice
- [Deny an unauthorized request to view case evidence](../../e2e/features/employee-service-relations/people-operations.feature#L81) — Passed twice

### finance-and-spend/admin.feature

- [Review an expense claim before deciding · Example #1](../../e2e/features/finance-and-spend/admin.feature#L14) — Passed twice
- [Review an expense claim before deciding · Example #2](../../e2e/features/finance-and-spend/admin.feature#L15) — Passed twice
- [Decide a corrected claim using its revised evidence · Example #1](../../e2e/features/finance-and-spend/admin.feature#L29) — Draft
- [Decide a corrected claim using its revised evidence · Example #2](../../e2e/features/finance-and-spend/admin.feature#L30) — Draft
- [Reject a decision based on the version before correction](../../e2e/features/finance-and-spend/admin.feature#L33) — Draft
- [Prevent a claimant from approving their own expense claim](../../e2e/features/finance-and-spend/admin.feature#L42) — Passed twice
- [Review a rejected reimbursement payment](../../e2e/features/finance-and-spend/admin.feature#L49) — Passed twice
- [Review an approved supplier invoice before posting it](../../e2e/features/finance-and-spend/admin.feature#L56) — Passed twice
- [Reconcile a payment with accounting records](../../e2e/features/finance-and-spend/admin.feature#L63) — Passed twice
- [Correct a posted accounting entry](../../e2e/features/finance-and-spend/admin.feature#L70) — Passed twice
- [Prepare a financial report](../../e2e/features/finance-and-spend/admin.feature#L77) — Passed twice
- [Record work asset acquisition alongside custody](../../e2e/features/finance-and-spend/admin.feature#L84) — Passed twice

### finance-and-spend/contractor.feature

- [Submit an invoice for contracted work](../../e2e/features/finance-and-spend/contractor.feature#L6) — Passed twice
- [Respond to an invoice returned for correction](../../e2e/features/finance-and-spend/contractor.feature#L13) — Passed twice
- [Check a rejected invoice payment](../../e2e/features/finance-and-spend/contractor.feature#L20) — Passed twice

### finance-and-spend/employee.feature

- [Submit an expense with evidence](../../e2e/features/finance-and-spend/employee.feature#L6) — Passed twice
- [Submit an expense when evidence is missing](../../e2e/features/finance-and-spend/employee.feature#L13) — Passed twice
- [Identify a possible duplicate claim](../../e2e/features/finance-and-spend/employee.feature#L20) — Passed twice
- [Review claim currency alongside transaction date](../../e2e/features/finance-and-spend/employee.feature#L26) — Passed twice
- [Return an expense claim with a reason](../../e2e/features/finance-and-spend/employee.feature#L33) — Passed twice
- [Correct a returned expense claim](../../e2e/features/finance-and-spend/employee.feature#L39) — Passed twice

### global-workforce/people-ops.feature

- [Route a proposed new-country work arrangement for local review](../../e2e/features/global-workforce/people-ops.feature#L6) — Passed twice
- [Pause an arrangement while the legal employer or engagement model is unknown](../../e2e/features/global-workforce/people-ops.feature#L13) — Passed twice
- [Reassess a work-location change before its effective date](../../e2e/features/global-workforce/people-ops.feature#L20) — Passed twice
- [Recover when a local review handoff receives no response](../../e2e/features/global-workforce/people-ops.feature#L27) — Passed twice

### global-workforce/worker.feature

- [Request permission to work temporarily from another country](../../e2e/features/global-workforce/worker.feature#L6) — Passed twice
- [Correct the dates or location in a pending mobility request](../../e2e/features/global-workforce/worker.feature#L13) — Passed twice
- [Ask for help when a mobility request has no status](../../e2e/features/global-workforce/worker.feature#L20) — Passed twice

### identity-workplace-technology/administrator.feature

- [Provision approved access for a joiner](../../e2e/features/identity-workplace-technology/administrator.feature#L9) — Passed twice
- [Resolve failed provisioning](../../e2e/features/identity-workplace-technology/administrator.feature#L18) — Passed twice
- [Reconcile access after a mover event](../../e2e/features/identity-workplace-technology/administrator.feature#L27) — Passed twice
- [Remove access when a worker leaves](../../e2e/features/identity-workplace-technology/administrator.feature#L35) — Passed twice
- [Review access that conflicts with a worker's current role](../../e2e/features/identity-workplace-technology/administrator.feature#L45) — Passed twice
- [Respond when a person leaves a shared-account group](../../e2e/features/identity-workplace-technology/administrator.feature#L53) — Passed twice
- [Assess a lost workplace device](../../e2e/features/identity-workplace-technology/administrator.feature#L61) — Passed twice
- [Record equipment returned at separation](../../e2e/features/identity-workplace-technology/administrator.feature#L70) — Passed twice
- [Review software access at separation](../../e2e/features/identity-workplace-technology/administrator.feature#L78) — Passed twice

### identity-workplace-technology/contractor.feature

- [Request access for an approved engagement](../../e2e/features/identity-workplace-technology/contractor.feature#L9) — Passed twice
- [Confirm receipt of assigned equipment](../../e2e/features/identity-workplace-technology/contractor.feature#L19) — Passed twice
- [Review access after an engagement change](../../e2e/features/identity-workplace-technology/contractor.feature#L27) — Passed twice
- [Report lost assigned equipment](../../e2e/features/identity-workplace-technology/contractor.feature#L35) — Passed twice
- [End contractor access at the agreed end of engagement](../../e2e/features/identity-workplace-technology/contractor.feature#L45) — Passed twice
- [Return equipment at engagement end](../../e2e/features/identity-workplace-technology/contractor.feature#L55) — Passed twice

### identity-workplace-technology/employee.feature

- [Request least-privilege access for a new role](../../e2e/features/identity-workplace-technology/employee.feature#L9) — Passed twice
- [Confirm custody of assigned equipment](../../e2e/features/identity-workplace-technology/employee.feature#L19) — Passed twice
- [Request access after a role or location change](../../e2e/features/identity-workplace-technology/employee.feature#L27) — Passed twice
- [Report lost equipment](../../e2e/features/identity-workplace-technology/employee.feature#L35) — Passed twice
- [Challenge access that blocks assigned work](../../e2e/features/identity-workplace-technology/employee.feature#L45) — Passed twice
- [Return equipment when work ends](../../e2e/features/identity-workplace-technology/employee.feature#L53) — Passed twice

### onboarding/admin.feature

- [Prepare onboarding for an employee](../../e2e/features/onboarding/admin.feature#L9) — Passed twice
- [Track the employer's United States Form I-9 review deadline](../../e2e/features/onboarding/admin.feature#L17) — Passed twice
- [Update onboarding after an approved start-date change](../../e2e/features/onboarding/admin.feature#L27) — Passed twice
- [Arrange approved access or equipment for a new employee](../../e2e/features/onboarding/admin.feature#L34) — Passed twice
- [Assign role-relevant orientation](../../e2e/features/onboarding/admin.feature#L41) — Passed twice
- [Refuse an unauthorized onboarding change](../../e2e/features/onboarding/admin.feature#L48) — Passed twice
- [Route an engagement agreement for required approval](../../e2e/features/onboarding/admin.feature#L56) — Passed twice
- [Review onboarding progress](../../e2e/features/onboarding/admin.feature#L64) — Passed twice
- [Remind a worker about outstanding tasks](../../e2e/features/onboarding/admin.feature#L72) — Passed twice
- [Provide an authorized onboarding status report](../../e2e/features/onboarding/admin.feature#L80) — Passed twice
- [Configure a start-date onboarding reminder](../../e2e/features/onboarding/admin.feature#L88) — Passed twice
- [Narrow an onboarding trigger to relevant changes](../../e2e/features/onboarding/admin.feature#L96) — Passed twice
- [Recover when workflow ownership or access changes](../../e2e/features/onboarding/admin.feature#L104) — Passed twice

### onboarding/contractor.feature

- [Confirm the contracting business before contractor onboarding proceeds](../../e2e/features/onboarding/contractor.feature#L10) — Passed twice
- [Configure contractor invitation expiry for an organization](../../e2e/features/onboarding/contractor.feature#L20) — Passed twice
- [Record the confirmed contracting business identity](../../e2e/features/onboarding/contractor.feature#L28) — Passed twice
- [Issue an expiring invitation to a named contractor](../../e2e/features/onboarding/contractor.feature#L36) — Passed twice
- [Reject a second pending invitation for the same contractor email](../../e2e/features/onboarding/contractor.feature#L45) — Passed twice
- [Resend a pending contractor invitation with a new one-time link](../../e2e/features/onboarding/contractor.feature#L56) — Passed twice
- [Opening an unavailable link has no effect on the invitation · Example #1](../../e2e/features/onboarding/contractor.feature#L78) — Draft
- [Opening an unavailable link has no effect on the invitation · Example #2](../../e2e/features/onboarding/contractor.feature#L79) — Draft
- [Opening an unavailable link has no effect on the invitation · Example #3](../../e2e/features/onboarding/contractor.feature#L80) — Draft
- [The replacement link is usable before the original deadline](../../e2e/features/onboarding/contractor.feature#L83) — Draft
- [Start U.S. contractor onboarding with configured service tasks](../../e2e/features/onboarding/contractor.feature#L90) — Placeholder
- [Prepare an agreement for a contractor engagement](../../e2e/features/onboarding/contractor.feature#L105) — Passed twice
- [Review the agreement status](../../e2e/features/onboarding/contractor.feature#L113) — Passed twice
- [Provide requested contractor or business details](../../e2e/features/onboarding/contractor.feature#L121) — Passed twice
- [Submit requested engagement evidence](../../e2e/features/onboarding/contractor.feature#L130) — Passed twice
- [Resolve missing commercial terms before work submission](../../e2e/features/onboarding/contractor.feature#L138) — Passed twice
- [Report a changed engagement start date](../../e2e/features/onboarding/contractor.feature#L146) — Passed twice
- [Confirm access or equipment needed for the engagement](../../e2e/features/onboarding/contractor.feature#L153) — Passed twice
- [Ask why requested personal or business data is needed](../../e2e/features/onboarding/contractor.feature#L160) — Passed twice
- [Correct engagement evidence after reviewer feedback](../../e2e/features/onboarding/contractor.feature#L167) — Passed twice
- [Review contractor access at engagement end](../../e2e/features/onboarding/contractor.feature#L176) — Passed twice

### onboarding/employee.feature

- [Complete assigned onboarding tasks](../../e2e/features/onboarding/employee.feature#L10) — Passed twice
- [Provide requested identity or work-eligibility evidence](../../e2e/features/onboarding/employee.feature#L17) — Passed twice
- [Sign an employment agreement](../../e2e/features/onboarding/employee.feature#L25) — Passed twice
- [Submit payment information](../../e2e/features/onboarding/employee.feature#L33) — Passed twice
- [Change payment information](../../e2e/features/onboarding/employee.feature#L41) — Passed twice
- [Review available benefit enrollment steps](../../e2e/features/onboarding/employee.feature#L49) — Passed twice
- [Receive role-relevant induction information](../../e2e/features/onboarding/employee.feature#L57) — Passed twice
- [Complete the employee section of a United States work-authorization form](../../e2e/features/onboarding/employee.feature#L65) — Passed twice
- [Receive start instructions or assigned equipment](../../e2e/features/onboarding/employee.feature#L73) — Passed twice
- [Complete required hazard training at assignment](../../e2e/features/onboarding/employee.feature#L80) — Passed twice
- [Report a changed start date](../../e2e/features/onboarding/employee.feature#L88) — Passed twice
- [Correct onboarding information that was submitted incorrectly](../../e2e/features/onboarding/employee.feature#L95) — Passed twice
- [Resolve an onboarding task that cannot be completed](../../e2e/features/onboarding/employee.feature#L103) — Passed twice

### organizations/organization-creation.feature

- [Set up a for-profit business workspace](../../e2e/features/organizations/organization-creation.feature#L12) — Placeholder
- [Set up a nonprofit organization workspace](../../e2e/features/organizations/organization-creation.feature#L24) — Placeholder
- [Set up a public-sector organization workspace](../../e2e/features/organizations/organization-creation.feature#L35) — Placeholder
- [Set up another type of organization workspace](../../e2e/features/organizations/organization-creation.feature#L45) — Placeholder
- [Collect legal or tax details only when an enabled service requires them](../../e2e/features/organizations/organization-creation.feature#L55) — Placeholder

### pay-and-benefits/admin.feature

- [Review payroll inputs before calculation](../../e2e/features/pay-and-benefits/admin.feature#L9) — Passed twice
- [Approve reviewed payroll results](../../e2e/features/pay-and-benefits/admin.feature#L16) — Passed twice
- [Track a payroll payment that has not completed](../../e2e/features/pay-and-benefits/admin.feature#L23) — Passed twice
- [Review U.S. wage records for tax reporting in tax year 2025](../../e2e/features/pay-and-benefits/admin.feature#L31) — Passed twice
- [Correct a filed U.S. wage statement](../../e2e/features/pay-and-benefits/admin.feature#L39) — Passed twice

### pay-and-benefits/contractor.feature

- [Submit an invoice for contracted work](../../e2e/features/pay-and-benefits/contractor.feature#L9) — Passed twice
- [Approve a reviewed contractor invoice](../../e2e/features/pay-and-benefits/contractor.feature#L16) — Passed twice
- [Resolve a disputed contractor invoice](../../e2e/features/pay-and-benefits/contractor.feature#L23) — Passed twice
- [Determine U.S. contractor information reporting for tax year 2025](../../e2e/features/pay-and-benefits/contractor.feature#L30) — Passed twice

### pay-and-benefits/employee.feature

- [Review a pay statement](../../e2e/features/pay-and-benefits/employee.feature#L9) — Passed twice
- [Receive a U.S. wage statement for tax year 2025](../../e2e/features/pay-and-benefits/employee.feature#L17) — Passed twice
- [Report an apparent wage statement error](../../e2e/features/pay-and-benefits/employee.feature#L25) — Passed twice

### people-analytics/analyst.feature

- [Select only measures needed for a stated reporting purpose](../../e2e/features/people-analytics/analyst.feature#L7) — Passed twice
- [Restrict a small-group result before sharing](../../e2e/features/people-analytics/analyst.feature#L14) — Passed twice
- [Correct an inaccurate workforce measure](../../e2e/features/people-analytics/analyst.feature#L22) — Passed twice
- [Resolve a disputed metric definition before release](../../e2e/features/people-analytics/analyst.feature#L30) — Passed twice
- [Review a report export for disclosure risk](../../e2e/features/people-analytics/analyst.feature#L38) — Passed twice
- [Deny an export when report access is not authorized](../../e2e/features/people-analytics/analyst.feature#L46) — Passed twice
- [Avoid treating an aggregate trend as an individual employment decision](../../e2e/features/people-analytics/analyst.feature#L54) — Passed twice

### people-analytics/manager.feature

- [Use an authorized report for team planning](../../e2e/features/people-analytics/manager.feature#L7) — Passed twice
- [Receive a protected result for a small team](../../e2e/features/people-analytics/manager.feature#L15) — Passed twice
- [Request review before using a report to make a consequential decision](../../e2e/features/people-analytics/manager.feature#L23) — Passed twice

### people-analytics/people-ops.feature

- [Give report access only for an authorized work purpose](../../e2e/features/people-analytics/people-ops.feature#L7) — Passed twice
- [Route a disputed source record for correction](../../e2e/features/people-analytics/people-ops.feature#L15) — Passed twice
- [Apply a documented retention rule to analytics data](../../e2e/features/people-analytics/people-ops.feature#L23) — Passed twice
- [Review a proposed solely automated workforce decision](../../e2e/features/people-analytics/people-ops.feature#L31) — Passed twice

### performance-talent-learning/administrator.feature

- [Correct a disputed factual record](../../e2e/features/performance-talent-learning/administrator.feature#L7) — Passed twice
- [Track required learning](../../e2e/features/performance-talent-learning/administrator.feature#L14) — Passed twice
- [Maintain qualification evidence](../../e2e/features/performance-talent-learning/administrator.feature#L21) — Passed twice
- [Review succession coverage](../../e2e/features/performance-talent-learning/administrator.feature#L28) — Passed twice

### performance-talent-learning/manager.feature

- [Review performance with worker context](../../e2e/features/performance-talent-learning/manager.feature#L8) — Passed twice
- [Adjust expectations after a manager change](../../e2e/features/performance-talent-learning/manager.feature#L15) — Passed twice
- [Address a missed objective deadline](../../e2e/features/performance-talent-learning/manager.feature#L22) — Passed twice
- [Assign development learning](../../e2e/features/performance-talent-learning/manager.feature#L29) — Passed twice

### performance-talent-learning/worker.feature

- [Agree an objective](../../e2e/features/performance-talent-learning/worker.feature#L8) — Passed twice
- [Add a response to a review](../../e2e/features/performance-talent-learning/worker.feature#L15) — Passed twice
- [Report inaccessible assigned learning](../../e2e/features/performance-talent-learning/worker.feature#L22) — Passed twice
- [Route an access barrier and show the worker who can help](../../e2e/features/performance-talent-learning/worker.feature#L28) — Draft
- [Offering an alternative leaves the assignment blocked until the worker can access it](../../e2e/features/performance-talent-learning/worker.feature#L39) — Draft
- [Resume the same assignment after the worker confirms access](../../e2e/features/performance-talent-learning/worker.feature#L46) — Draft
- [Keep the same support owner when an alternative is also inaccessible](../../e2e/features/performance-talent-learning/worker.feature#L55) — Draft
- [Record learning completion](../../e2e/features/performance-talent-learning/worker.feature#L64) — Passed twice

### procurement-and-supply-chain/approver.feature

- [Approve a complete purchase request](../../e2e/features/procurement-and-supply-chain/approver.feature#L8) — Passed twice
- [Reject a purchase outside the approver's authority](../../e2e/features/procurement-and-supply-chain/approver.feature#L17) — Passed twice
- [Return a request with insufficient evidence](../../e2e/features/procurement-and-supply-chain/approver.feature#L23) — Passed twice

### procurement-and-supply-chain/buyer.feature

- [Record a proposed supplier for qualification](../../e2e/features/procurement-and-supply-chain/buyer.feature#L10) — Passed twice
- [Compare supplier responses against a stated requirement](../../e2e/features/procurement-and-supply-chain/buyer.feature#L16) — Passed twice
- [Escalate a supplier risk finding](../../e2e/features/procurement-and-supply-chain/buyer.feature#L25) — Passed twice
- [Record supplier failure against an agreed delivery](../../e2e/features/procurement-and-supply-chain/buyer.feature#L33) — Passed twice
- [Review expired supplier evidence](../../e2e/features/procurement-and-supply-chain/buyer.feature#L40) — Passed twice
- [Refer a mismatched supplier invoice for review](../../e2e/features/procurement-and-supply-chain/buyer.feature#L48) — Passed twice

### procurement-and-supply-chain/receiver.feature

- [Record a complete delivery](../../e2e/features/procurement-and-supply-chain/receiver.feature#L9) — Passed twice
- [Stop an unsafe delivery unloading condition](../../e2e/features/procurement-and-supply-chain/receiver.feature#L17) — Passed twice
- [Record a partial delivery](../../e2e/features/procurement-and-supply-chain/receiver.feature#L24) — Passed twice
- [Record damaged goods separately from accepted stock](../../e2e/features/procurement-and-supply-chain/receiver.feature#L30) — Passed twice
- [Report a stock count discrepancy](../../e2e/features/procurement-and-supply-chain/receiver.feature#L38) — Passed twice

### procurement-and-supply-chain/requester.feature

- [Submit a request for a defined business need](../../e2e/features/procurement-and-supply-chain/requester.feature#L8) — Passed twice
- [Identify a request that bypasses purchasing controls](../../e2e/features/procurement-and-supply-chain/requester.feature#L15) — Passed twice
- [Request an item without a required business detail](../../e2e/features/procurement-and-supply-chain/requester.feature#L23) — Passed twice

### procurement-and-supply-chain/supplier.feature

- [Confirm an order with its delivery date](../../e2e/features/procurement-and-supply-chain/supplier.feature#L8) — Passed twice
- [Notify the buyer of a late delivery](../../e2e/features/procurement-and-supply-chain/supplier.feature#L14) — Passed twice
- [Submit an invoice for delivered goods](../../e2e/features/procurement-and-supply-chain/supplier.feature#L20) — Passed twice

### product-sales-customer-delivery/billing.feature

- [Hand off a completed delivery for billing review](../../e2e/features/product-sales-customer-delivery/billing.feature#L6) — Passed twice
- [Raise a billing dispute](../../e2e/features/product-sales-customer-delivery/billing.feature#L14) — Passed twice
- [Notify a U.S. credit-card issuer about a qualifying billing error](../../e2e/features/product-sales-customer-delivery/billing.feature#L22) — Placeholder

### product-sales-customer-delivery/customer-support.feature

- [Submit a support request about a delivery](../../e2e/features/product-sales-customer-delivery/customer-support.feature#L6) — Passed twice
- [Escalate an unresolved support request](../../e2e/features/product-sales-customer-delivery/customer-support.feature#L14) — Passed twice
- [Correct an inaccessible support form error](../../e2e/features/product-sales-customer-delivery/customer-support.feature#L22) — Placeholder
- [Close a resolved customer request](../../e2e/features/product-sales-customer-delivery/customer-support.feature#L31) — Passed twice

### product-sales-customer-delivery/customer.feature

- [Review an accepted order](../../e2e/features/product-sales-customer-delivery/customer.feature#L6) — Passed twice
- [Request an order change](../../e2e/features/product-sales-customer-delivery/customer.feature#L13) — Passed twice
- [Submit a customer request through an accessible channel](../../e2e/features/product-sales-customer-delivery/customer.feature#L21) — Placeholder
- [Cancel a U.S. merchandise order after shipment delay notice](../../e2e/features/product-sales-customer-delivery/customer.feature#L30) — Placeholder

### product-sales-customer-delivery/delivery-operations.feature

- [Start fulfillment for a confirmed order](../../e2e/features/product-sales-customer-delivery/delivery-operations.feature#L6) — Passed twice
- [Report an unavailable supply or delivery capacity](../../e2e/features/product-sales-customer-delivery/delivery-operations.feature#L14) — Passed twice
- [Report a failed delivery attempt](../../e2e/features/product-sales-customer-delivery/delivery-operations.feature#L22) — Passed twice
- [Apply an approved order change to fulfillment](../../e2e/features/product-sales-customer-delivery/delivery-operations.feature#L30) — Passed twice

### product-sales-customer-delivery/product-portfolio.feature

- [Review customer feedback before changing an offering](../../e2e/features/product-sales-customer-delivery/product-portfolio.feature#L8) — Passed twice
- [Record an offering change before it is sold](../../e2e/features/product-sales-customer-delivery/product-portfolio.feature#L16) — Passed twice

### product-sales-customer-delivery/sales.feature

- [Confirm an order with available supply](../../e2e/features/product-sales-customer-delivery/sales.feature#L6) — Passed twice
- [Request a change to an accepted order](../../e2e/features/product-sales-customer-delivery/sales.feature#L14) — Passed twice
- [Decline an order when supply or capacity is unavailable](../../e2e/features/product-sales-customer-delivery/sales.feature#L22) — Passed twice
- [Offer a choice when a U.S. merchandise shipment will be delayed](../../e2e/features/product-sales-customer-delivery/sales.feature#L30) — Placeholder

### projects-assets-operations/operations-assets.feature

- [Assign an available project asset](../../e2e/features/projects-assets-operations/operations-assets.feature#L7) — Placeholder
- [Keep an unavailable asset from being assigned](../../e2e/features/projects-assets-operations/operations-assets.feature#L17) — Placeholder
- [Request an asset that the organization does not hold](../../e2e/features/projects-assets-operations/operations-assets.feature#L26) — Placeholder
- [Record an asset handoff between project custodians](../../e2e/features/projects-assets-operations/operations-assets.feature#L35) — Placeholder
- [Record incomplete acceptance without closing the deliverable](../../e2e/features/projects-assets-operations/operations-assets.feature#L44) — Placeholder

### projects-assets-operations/project-lead.feature

- [Approve a project plan with a defined scope](../../e2e/features/projects-assets-operations/project-lead.feature#L7) — Passed twice
- [Route a proposed scope change for impact review](../../e2e/features/projects-assets-operations/project-lead.feature#L17) — Placeholder
- [Escalate a risk beyond the project lead's authority](../../e2e/features/projects-assets-operations/project-lead.feature#L27) — Placeholder
- [Decide a budget exception before further commitment](../../e2e/features/projects-assets-operations/project-lead.feature#L36) — Placeholder
- [Review a milestone that has passed its target date](../../e2e/features/projects-assets-operations/project-lead.feature#L44) — Placeholder
- [Close a project after accepted deliverables with recorded handoffs](../../e2e/features/projects-assets-operations/project-lead.feature#L52) — Placeholder

### projects-assets-operations/project-team.feature

- [Assign work within a confirmed capacity window](../../e2e/features/projects-assets-operations/project-team.feature#L7) — Placeholder
- [Resolve a resource conflict before confirming an assignment](../../e2e/features/projects-assets-operations/project-team.feature#L18) — Placeholder
- [Reforecast work after a delivery delay](../../e2e/features/projects-assets-operations/project-team.feature#L26) — Placeholder
- [Request specialist capacity that is not available internally](../../e2e/features/projects-assets-operations/project-team.feature#L35) — Placeholder

### recruiting/candidate.feature

- [Submit a complete application](../../e2e/features/recruiting/candidate.feature#L6) — Placeholder
- [Correct an application before its stated deadline](../../e2e/features/recruiting/candidate.feature#L13) — Placeholder
- [Request an accommodation for a selection step](../../e2e/features/recruiting/candidate.feature#L20) — Placeholder
- [Answer a job-function question without a pre-offer medical inquiry](../../e2e/features/recruiting/candidate.feature#L27) — Placeholder
- [Review a report before an adverse hiring decision](../../e2e/features/recruiting/candidate.feature#L34) — Placeholder
- [Withdraw from consideration](../../e2e/features/recruiting/candidate.feature#L41) — Placeholder
- [Receive an unsuccessful outcome](../../e2e/features/recruiting/candidate.feature#L48) — Placeholder
- [Attempt to apply after a vacancy closes](../../e2e/features/recruiting/candidate.feature#L55) — Placeholder

### recruiting/hiring-manager.feature

- [Request recruitment for a defined workforce need](../../e2e/features/recruiting/hiring-manager.feature#L6) — Placeholder
- [Review candidates against agreed criteria](../../e2e/features/recruiting/hiring-manager.feature#L13) — Placeholder
- [Record an evidence-based final recommendation](../../e2e/features/recruiting/hiring-manager.feature#L20) — Placeholder
- [Receive only recruitment information needed for the hiring handoff](../../e2e/features/recruiting/hiring-manager.feature#L27) — Placeholder

### recruiting/recruiter.feature

- [Open an approved requisition](../../e2e/features/recruiting/recruiter.feature#L6) — Passed twice
- [Publish a vacancy with defined criteria](../../e2e/features/recruiting/recruiter.feature#L13) — Passed twice
- [Apply the same job-related criteria to each application](../../e2e/features/recruiting/recruiter.feature#L20) — Passed twice
- [Keep an accommodation request separate from selection scoring](../../e2e/features/recruiting/recruiter.feature#L27) — Passed twice
- [Record an assessment decision with evidence](../../e2e/features/recruiting/recruiter.feature#L34) — Passed twice
- [Pause a report-based rejection for pre-adverse notice](../../e2e/features/recruiting/recruiter.feature#L43) — Placeholder
- [Send an offer after selection approval](../../e2e/features/recruiting/recruiter.feature#L53) — Passed twice
- [Close unsuccessful applications with a recorded decision](../../e2e/features/recruiting/recruiter.feature#L62) — Placeholder
- [Preserve records when a relevant claim is pending](../../e2e/features/recruiting/recruiter.feature#L74) — Passed twice
- [Prevent publication without required approval](../../e2e/features/recruiting/recruiter.feature#L81) — Passed twice

### time-and-attendance/admin.feature

- [Publish an approved schedule](../../e2e/features/time-and-attendance/admin.feature#L8) — Passed twice
- [Review conflicting schedule assignments](../../e2e/features/time-and-attendance/admin.feature#L16) — Passed twice
- [Approve a submitted time record](../../e2e/features/time-and-attendance/admin.feature#L23) — Passed twice
- [Review a pending time correction](../../e2e/features/time-and-attendance/admin.feature#L30) — Passed twice
- [Approve a pending time correction](../../e2e/features/time-and-attendance/admin.feature#L37) — Passed twice
- [Decline a pending time correction](../../e2e/features/time-and-attendance/admin.feature#L44) — Passed twice
- [Deny a decision on the approver's own correction · Example #1](../../e2e/features/time-and-attendance/admin.feature#L61) — Draft
- [Deny a decision on the approver's own correction · Example #2](../../e2e/features/time-and-attendance/admin.feature#L62) — Draft
- [Decline an incorrect time record](../../e2e/features/time-and-attendance/admin.feature#L66) — Passed twice
- [Route work when the assigned approver is unavailable](../../e2e/features/time-and-attendance/admin.feature#L74) — Passed twice
- [Document a missing clock-out issue with a correction action](../../e2e/features/time-and-attendance/admin.feature#L81) — Passed twice
- [Document a manually identified duplicate-punch pair for review](../../e2e/features/time-and-attendance/admin.feature#L87) — Passed twice
- [Document a time-record exception note without changing source records · Example #1](../../e2e/features/time-and-attendance/admin.feature#L101) — Passed twice
- [Document a time-record exception note without changing source records · Example #2](../../e2e/features/time-and-attendance/admin.feature#L102) — Passed twice
- [Document a time-record exception note without changing source records · Example #3](../../e2e/features/time-and-attendance/admin.feature#L103) — Passed twice
- [Decide a leave request](../../e2e/features/time-and-attendance/admin.feature#L106) — Passed twice
- [Reconcile approved time before payroll](../../e2e/features/time-and-attendance/admin.feature#L113) — Passed twice

### time-and-attendance/contractor.feature

- [Review agreed work schedule](../../e2e/features/time-and-attendance/contractor.feature#L7) — Passed twice
- [Submit time against an agreed engagement](../../e2e/features/time-and-attendance/contractor.feature#L14) — Passed twice
- [Correct a submitted time record](../../e2e/features/time-and-attendance/contractor.feature#L22) — Passed twice

### time-and-attendance/employee.feature

- [Review a published schedule](../../e2e/features/time-and-attendance/employee.feature#L8) — Passed twice
- [Record a worked shift](../../e2e/features/time-and-attendance/employee.feature#L15) — Passed twice
- [Request a correction to an existing time record](../../e2e/features/time-and-attendance/employee.feature#L22) — Passed twice
- [Request time away](../../e2e/features/time-and-attendance/employee.feature#L29) — Passed twice
- [Review a denied time-away request](../../e2e/features/time-and-attendance/employee.feature#L37) — Passed twice
- [Check dates marked as public holidays](../../e2e/features/time-and-attendance/employee.feature#L44) — Passed twice
- [Review a shift near a time-zone change](../../e2e/features/time-and-attendance/employee.feature#L53) — Passed twice

### workflow-and-integrations/approver.feature

- [A correction is applied when one member of a nested approval policy approves](../../e2e/features/workflow-and-integrations/approver.feature#L7) — Passed twice
- [A correction remains unchanged when every approver in a one-of group rejects](../../e2e/features/workflow-and-integrations/approver.feature#L14) — Passed twice
- [Do not disclose restricted request information](../../e2e/features/workflow-and-integrations/approver.feature#L21) — Passed twice
- [Return a request that lacks decision-critical information](../../e2e/features/workflow-and-integrations/approver.feature#L29) — Passed twice

### workflow-and-integrations/integration-admin.feature

- [Transfer an approved record under an active permission](../../e2e/features/workflow-and-integrations/integration-admin.feature#L7) — Passed twice
- [Investigate a transfer without acknowledgement](../../e2e/features/workflow-and-integrations/integration-admin.feature#L15) — Passed twice
- [Resolve a duplicate or late transfer without silently duplicating work](../../e2e/features/workflow-and-integrations/integration-admin.feature#L23) — Passed twice
- [Correct a mismatch in field format or business meaning](../../e2e/features/workflow-and-integrations/integration-admin.feature#L31) — Passed twice
- [Stop a transfer after permission is revoked](../../e2e/features/workflow-and-integrations/integration-admin.feature#L39) — Passed twice
- [Recover a partially completed exchange](../../e2e/features/workflow-and-integrations/integration-admin.feature#L47) — Passed twice
- [Review a failed transfer in the exception queue](../../e2e/features/workflow-and-integrations/integration-admin.feature#L55) — Passed twice
- [Retry only after confirming the prior outcome](../../e2e/features/workflow-and-integrations/integration-admin.feature#L63) — Passed twice
- [Identify unresolved exchanges during routine monitoring](../../e2e/features/workflow-and-integrations/integration-admin.feature#L71) — Passed twice

### workflow-and-integrations/requester.feature

- [Submit a request with the information needed for a decision](../../e2e/features/workflow-and-integrations/requester.feature#L7) — Passed twice
- [Track a request awaiting a decision](../../e2e/features/workflow-and-integrations/requester.feature#L14) — Passed twice
- [See a privacy-safe explanation when access is limited](../../e2e/features/workflow-and-integrations/requester.feature#L22) — Passed twice

### workforce-records/administrator.feature

- [Establish an organization structure with a position](../../e2e/features/workforce-records/administrator.feature#L7) — Passed twice
- [Create an employee profile from approved engagement details](../../e2e/features/workforce-records/administrator.feature#L18) — Passed twice
- [Record a contractor without deciding legal status from title alone](../../e2e/features/workforce-records/administrator.feature#L25) — Passed twice
- [Flag a possible duplicate profile](../../e2e/features/workforce-records/administrator.feature#L34) — Passed twice
- [Resolve conflicting workforce details](../../e2e/features/workforce-records/administrator.feature#L44) — Passed twice
- [Record a change with a future effective date](../../e2e/features/workforce-records/administrator.feature#L51) — Passed twice
- [Correct an inaccurate worker record while preserving review evidence](../../e2e/features/workforce-records/administrator.feature#L59) — Passed twice
- [Deny access beyond an administrator's assigned responsibility](../../e2e/features/workforce-records/administrator.feature#L67) — Passed twice
- [Review a record approaching its retention limit](../../e2e/features/workforce-records/administrator.feature#L75) — Passed twice
- [Update a worker's reporting line with a work location](../../e2e/features/workforce-records/administrator.feature#L82) — Passed twice
- [Record an approved worker status change](../../e2e/features/workforce-records/administrator.feature#L91) — Passed twice
- [Correct a change entered after its effective date](../../e2e/features/workforce-records/administrator.feature#L101) — Passed twice
- [Link a Wyatt account to an employee profile](../../e2e/features/workforce-records/administrator.feature#L108) — Passed twice

### workforce-records/contractor.feature

- [Review contractor profile details](../../e2e/features/workforce-records/contractor.feature#L7) — Passed twice
- [Request correction of inaccurate contractor information](../../e2e/features/workforce-records/contractor.feature#L15) — Passed twice
- [Avoid access to another contractor's profile](../../e2e/features/workforce-records/contractor.feature#L23) — Passed twice

### workforce-records/employee.feature

- [Review the employee's own profile](../../e2e/features/workforce-records/employee.feature#L7) — Passed twice
- [Ask to correct an inaccurate profile detail](../../e2e/features/workforce-records/employee.feature#L16) — Passed twice
- [Receive the outcome of a correction request](../../e2e/features/workforce-records/employee.feature#L24) — Passed twice
- [Receive a declined correction request](../../e2e/features/workforce-records/employee.feature#L31) — Passed twice
- [Request information that is not visible in the profile](../../e2e/features/workforce-records/employee.feature#L42) — Passed twice

## Browser UI · 21 cases

19 passed in hosted ci, 2 placeholder.

### app-shell.feature

- [Public home introduces Wyatt and offers the main entry paths](../../e2e/features/app-shell.feature#L5) — Passed in hosted CI
- [Mobile navigation fits small screens and links are easy to tap and keyboard reachable](../../e2e/features/app-shell.feature#L12) — Passed in hosted CI
- [Account entry links open local account options · Example #1](../../e2e/features/app-shell.feature#L24) — Passed in hosted CI
- [Account entry links open local account options · Example #2](../../e2e/features/app-shell.feature#L25) — Passed in hosted CI
- [Product links open their destination pages · Example #1](../../e2e/features/app-shell.feature#L34) — Passed in hosted CI
- [Product links open their destination pages · Example #2](../../e2e/features/app-shell.feature#L35) — Passed in hosted CI
- [Customization link scrolls to workspace customization details](../../e2e/features/app-shell.feature#L37) — Passed in hosted CI
- [Every domain area is listed](../../e2e/features/app-shell.feature#L42) — Passed in hosted CI
- [Tracking page has a clear way back to the public home](../../e2e/features/app-shell.feature#L47) — Passed in hosted CI
- [Buttons use the organization's accent colour](../../e2e/features/app-shell.feature#L52) — Passed in hosted CI
- [Dark scheme follows the system preference](../../e2e/features/app-shell.feature#L57) — Passed in hosted CI

### contractor-reminders.feature

- [Review a contractor reminder before sending](../../e2e/features/contractor-reminders.feature#L8) — Placeholder
- [Cancel a prepared contractor reminder](../../e2e/features/contractor-reminders.feature#L20) — Placeholder

### login.feature

- [See and choose configured sign-in providers on Wyatt's login page](../../e2e/features/login.feature#L10) — Passed in hosted CI
- [Show a retry message when sign-up cannot be started](../../e2e/features/login.feature#L17) — Passed in hosted CI

### test-account-sign-in.feature

- [Enter the app as a Workspace administrator](../../e2e/features/test-account-sign-in.feature#L13) — Passed in hosted CI
- [Enter the app as a HR administrator](../../e2e/features/test-account-sign-in.feature#L14) — Passed in hosted CI
- [Enter the app as a Line manager](../../e2e/features/test-account-sign-in.feature#L15) — Passed in hosted CI
- [Enter the app as a Employee](../../e2e/features/test-account-sign-in.feature#L16) — Passed in hosted CI
- [Enter the app as a Contractor](../../e2e/features/test-account-sign-in.feature#L17) — Passed in hosted CI
- [Signing out clears the test account](../../e2e/features/test-account-sign-in.feature#L19) — Passed in hosted CI
