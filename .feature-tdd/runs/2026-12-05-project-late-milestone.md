# Review a milestone that has passed its target date

The acceptance scenario first failed because `projects.recordMilestoneProgress` was unregistered. The project lead can now record a milestone owner, forecast date, and completion status against an approved plan. The review shows an incomplete milestone as late after its target day in UTC and retains the approved target alongside the forecast.

Both focused Playwright runs passed with retries disabled. They cover the target-day boundary, ownership, historical reads after a later completion, matching retries, conflicting writes at the same timestamp, and isolation from another workspace.

## Scoped Vette review

Approved in self-review using nivoset/skills Vette revision `77790f3bb6eb384feaaef059bc1ef3c4a5e6e8e2`. The review covered authorization, data integrity, date handling, and retries. Progress records are append-only and reference the milestone position in the immutable approved plan. Only the lead can record progress, and authorized reviewers can read it. Reads select the latest progress at or before the review time, so newer updates cannot change a historical review.

Two consecutive service regression runs passed all 301 runnable cases with retries disabled. Of the 348 generated service cases, 34 use placeholder steps and 13 are drafts with missing definitions. Project and service type checks, service unit tests, and dependency boundaries passed. The next project closeout scenario reproduced the expected `Needs implementation` failure.

The subsequent hosted run passed build and unit tests, 301 service cases, and 16 browser cases. The two browser failures were the expected contractor reminder placeholders. [Playwright reports, traces, and browser videos](https://github.com/nivoset/wyatt/actions/runs/47541903939/artifacts/15942171743)
