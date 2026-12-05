# Keep an unavailable asset from being assigned

The acceptance scenario first failed because `projects.recordProjectAssetMaintenance` was unregistered. Operations can now record maintenance and assess an asset for a requested date range. Active custody and overlapping maintenance make an asset unavailable. The project lead can see the constraint and send a substitute or revised schedule to the configured Workflow approver.

The assignment and unavailable-asset scenarios each passed twice with retries disabled. The focused cases verify existing custody, maintenance overlap and its inclusive end date, blocked assignment, both alternative request paths, matching retries, and the substitute's availability while the request is pending.

## Scoped Vette review

Approved in self-review using nivoset/skills Vette revision `77790f3bb6eb384feaaef059bc1ef3c4a5e6e8e2`. The review covered custody, period boundaries, authorization, approval routing, and transaction safety. Maintenance and assignment take the same workspace-and-asset lock before writing. Alternative requests are scoped to the owning project lead and stored with their Workflow request in the same transaction. Approval records the decision on the proposal, and asset assignments still use the availability check when equipment is allocated.

Two consecutive service regression runs passed all 304 runnable cases with retries disabled. Of the 348 generated service cases, 31 use placeholder steps and 13 are drafts with missing definitions. Projects and service type checks, service unit tests, and dependency boundaries passed. The next asset-acquisition scenario reproduced the expected `Needs implementation` failure.
