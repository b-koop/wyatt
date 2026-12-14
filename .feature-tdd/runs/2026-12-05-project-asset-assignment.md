# Assign an available project asset

The acceptance scenario first failed because `projects.registerProjectAsset` was unregistered. An authorized operations owner can now record an available asset and assign it to a suitable task from an approved project plan. The asset record shows its project and task, custodian, intended use, and review date to authorized workspace readers.

Both focused runs passed with retries disabled. They verify that the reader cannot assign the asset, unsupported uses are rejected, concurrent matching requests leave one assignment, retries after the review date preserve the original assignment, conflicting terms are rejected, and another workspace cannot read the asset.

## Scoped Vette review

Approved in self-review using nivoset/skills Vette revision `77790f3bb6eb384feaaef059bc1ef3c4a5e6e8e2`. Scope covered workspace isolation, eligible use, custody, date handling, and concurrency. The asset registry and assignment are scoped to the workspace. The database allows one assignment per asset, and an identical retry reads back that assignment. The planned review date stays with the assignment, and custody persists through that date.

Two consecutive service regression runs on the final implementation passed all 303 runnable cases with retries disabled. Of the 348 generated service cases, 32 use placeholder steps and 13 are drafts with missing definitions. Projects and service type checks, service unit tests, and dependency boundaries passed. The next unavailable-asset scenario reproduced the expected `Needs implementation` failure.

The subsequent hosted run passed build and unit tests, 303 service cases, and 16 browser cases. The two browser failures were the expected contractor reminder placeholders. [Playwright reports, traces, and browser videos](https://github.com/nivoset/wyatt/actions/runs/47543042067/artifacts/15942258630)
