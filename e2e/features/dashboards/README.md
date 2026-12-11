# Dashboard workflow proposals

The five local test-account dashboards currently display role-specific sample data. The [test-account sign-in feature](../test-account-sign-in.feature) covers that preview. These draft scenarios describe proposed workflows for actual signed-in accounts, with fixture examples for review.

| Role | Draft scenario | Workflow dependency |
| --- | --- | --- |
| Workspace administrator | [DASHBOARD-001](workspace-administrator.feature) | Equipment request assignment and approval state |
| HR administrator | [DASHBOARD-002](hr-administrator.feature) | [Admin onboarding](../onboarding/admin.feature) and assigned starter cases |
| Line manager | [DASHBOARD-003](line-manager.feature) | [Leave request decision](../time-and-attendance/admin.feature), decision assignment, and pending queue |
| Employee | [DASHBOARD-004](employee.feature) | [Employee time-away request](../time-and-attendance/employee.feature), eligibility, and request status |
| Contractor | [DASHBOARD-005](contractor.feature) | [Contractor onboarding](../onboarding/contractor.feature) and engagement task ownership |

The [account landing proposal](../authentication/account-landing.feature) owns the shared rules under discussion for configured sections, ungranted items, and empty work queues. The workflow scenarios assume an authorized assignment for each example. Production role grants, the records that populate each queue, the final time-off form fields, and the document review completion rules still need product validation. The workflows have no browser step mappings yet.
