# Dashboard workflow acceptance

The five draft scenarios exercise signed-in dashboards through the auth integration project. Fixtures create isolated workspaces and persisted records for each example. The [test-account sign-in feature](../test-account-sign-in.feature) covers the sample-data previews.

| Role | Draft scenario | Workflow dependency |
| --- | --- | --- |
| Equipment reviewer | [DASHBOARD-001](workspace-administrator.feature) | Assigned equipment queue and pending decision details |
| HR administrator | [DASHBOARD-002](hr-administrator.feature) | [Admin onboarding](../onboarding/admin.feature) and assigned starter cases |
| Line manager | [DASHBOARD-003](line-manager.feature) | [Leave request decision](../time-and-attendance/admin.feature), decision assignment, and pending queue |
| Employee | [DASHBOARD-004](employee.feature) | [Employee time-away request](../time-and-attendance/employee.feature), eligibility, and request status |
| Contractor | [DASHBOARD-005](contractor.feature) | [Contractor onboarding](../onboarding/contractor.feature) and engagement task ownership |

The [account landing proposal](../authentication/account-landing.feature) covers configured sections, ungranted items, and empty work queues. The workflow scenarios use explicit reviewer grants and assignments where applicable. The equipment scenario ends at request detail. The contractor scenario ends at document references and review instructions. The drafts retain their human-validation tags.
