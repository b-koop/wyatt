# HR/ERP capability map

This map classifies common business-process families for commercial HR plus ERP suites. It does not describe one product, guarantee a feature, or define subscription entitlements.

## Main workforce delivery paths

| Path | Typical user goal | Typical process outcomes |
|---|---|---|
| Workforce strategy plus planning | Plan roles, skills, staffing, plus workforce cost | Approved workforce plans, role structures, plus capacity forecasts |
| Recruiting plus selection | Attract applicants, assess candidates, plus make offers | Candidate records, selection decisions, offers, plus hiring handoffs |
| Hiring plus engagement | Establish an employee, contractor, or other work relationship | Approved engagement details, agreements, required evidence, plus start conditions |
| Onboarding plus induction | Prepare a worker to join plus understand the organization plus role | Required information, agreements, orientation, access, equipment, plus assigned tasks |
| Workforce records plus organization | Maintain worker, role, manager, location, plus organization records | Current workforce profiles, org structures, plus documented changes |
| Work time, scheduling, plus absence | Plan shifts, record work, plus manage leave | Schedules, time records, exceptions, leave decisions, plus payroll inputs |
| Payroll plus compensation | Calculate, review, approve, plus pay compensation | Pay-run decisions, wage statements, tax filings, payment records, plus corrections |
| Benefits plus retirement | Explain eligibility, collect elections, plus coordinate deductions | Benefit elections, dependent records, contribution instructions, plus deduction inputs |
| Performance plus talent | Set goals, review performance, identify skills, plus plan succession | Reviews, development actions, talent plans, plus succession records |
| Learning plus capability | Assign learning plus develop job skills | Learning plans, completion evidence, qualifications, plus capability records |
| Employee relations plus service | Resolve workplace questions, cases, plus concerns | Assigned cases, decisions, communications, plus supporting records |
| Engagement plus wellbeing | Gather feedback plus plan responses | Survey results, wellbeing actions, plus follow-up measures |
| Mobility plus workforce change | Change role, manager, location, hours, or engagement terms | Approved changes, updated records, plus related pay, access, or legal reviews |
| Exit plus offboarding | End a work relationship plus recover organizational access or property | Separation records, final-pay steps, access changes, asset return, plus retained records |
| People analytics plus reporting | Review workforce trends plus required measures | Reports, workforce measures, plus documented decisions |

CIPD describes people practices across the employee lifecycle plus identifies specialisms such as resourcing, learning, employee relations, reward, wellbeing, plus people analytics. These are professional practice categories, not software modules or plan commitments. [CIPD people practice](https://www.cipd.org/en/the-people-profession/the-profession-map/explore-the-profession-map/core-knowledge/people-practice/); [CIPD specialist knowledge](https://www.cipd.org/en/the-people-profession/the-profession-map/explore-the-profession-map/specialist-knowledge/)

## Adjacent workforce technology paths

| Path | Typical user goal | Typical process outcomes |
|---|---|---|
| Identity plus access | Grant, change, plus remove access as work relationships change | Access decisions, account lifecycle events, plus access review records |
| Equipment plus software | Assign, support, recover, plus retire workplace equipment or software | Asset assignments, service requests, returns, plus inventory records |
| Documents plus signatures | Prepare, review, sign, store, plus retrieve work-related documents | Document versions, signature status, access history, plus retention actions |
| Workflow plus integration | Route tasks plus exchange authorized records across systems | Assigned work, approvals, transfer results, plus exception queues |
| Expense plus spend | Submit, review, reimburse, plus report work expenses | Claims, approvals, payments, plus accounting entries |

These paths may be separate products, add-ons, integrations, or manual processes. Their presence in a suite is not assumed.

## Enterprise process families

The APQC Cross-Industry Process Classification Framework groups business work into these broad families. It is a customizable process taxonomy; it does not imply that every organization or software suite uses every family. [APQC Cross-Industry PCF, Version 8.0](https://www.apqc.org/resource-library/resource-listing/apqc-process-classification-framework-pcf-cross-industry-pdf-13)

| Family | Example process scope |
|---|---|
| Strategy | Set direction, objectives, plus business plans |
| Product plus service development | Design, change, plus retire products or services |
| Marketing plus sales | Understand markets, manage demand, plus sell offerings |
| Supply chain | Plan supply, source goods plus services, manage inventory, plus move materials |
| Service delivery | Plan plus provide customer or internal services |
| Customer service | Receive requests, resolve issues, plus manage customer experience |
| Human capital | Plan, acquire, develop, reward, plus manage workers |
| Information technology | Plan, deliver, secure, plus support technology services |
| Financial resources | Manage accounting, cash, payables, receivables, tax, plus reporting |
| Assets | Acquire, maintain, plus retire physical or financial assets |
| Risk plus resilience | Identify risk, manage compliance, remediate issues, plus maintain resilience |
| External relationships | Manage partners, regulators, communities, plus other outside parties |
| Business capabilities | Manage process improvement, knowledge, change, plus organizational capabilities |

### End-to-end value streams

These flows cross process families. Map each handoff, decision, record, payment, plus exception separately.

- **Hire to retire:** workforce planning, recruitment, hiring, onboarding, changes, pay, development, plus exit.
- **Procure to pay:** supplier selection, purchasing, receipt, invoice review, payment, plus accounting.
- **Order to cash:** sales, order acceptance, fulfillment or service delivery, billing, collection, plus accounting.
- **Plan to deliver:** demand planning, capacity, materials or service preparation, delivery, plus review.
- **Request to resolution:** request intake, routing, decision, work, communication, plus closure.

## What paid suites may package

Commercial subscriptions may package some of these capabilities as a core system, a module, a service, or an integration:

- Workforce records plus organization management.
- Recruiting, hiring, onboarding, plus worker services.
- Payroll, tax support, time, scheduling, plus leave.
- Benefits, retirement, compensation, plus expense processes.
- Performance, skills, learning, workforce planning, plus analytics.
- Global employment support, contractor administration, plus mobility.
- Identity, devices, access, workflow, plus integrations.
- Finance, procurement, inventory, service delivery, plus reporting.

This list is a generic evaluation checklist, not a claim that any named package includes those capabilities. Exact price, plan, country, worker type, service scope, plus add-on eligibility are outside this vendor-neutral map.

## Detailed behavior coverage

Role-based scenarios cover 16 main subscription capability families. A separate contracts path is also represented. Together, these scenarios are generic workflow candidates, not verified product behavior or paid entitlements.

**Workforce:** [workforce records](../workforce-records/employee.feature), [recruiting](../recruiting/candidate.feature), [onboarding](../onboarding/employee.feature), [global workforce](../global-workforce/worker.feature), [contracts](../contracts/employee.feature), [time plus attendance](../time-and-attendance/employee.feature), [pay plus benefits](../pay-and-benefits/employee.feature), [benefits plus retirement](../benefits-and-retirement/employee.feature), [performance, talent, plus learning](../performance-talent-learning/worker.feature), [employee service plus relations](../employee-service-relations/employee.feature), [people analytics](../people-analytics/analyst.feature), [identity plus workplace technology](../identity-workplace-technology/employee.feature).

**Enterprise plus cross-functional:** [finance plus spend](../finance-and-spend/employee.feature), [procurement plus supply chain](../procurement-and-supply-chain/requester.feature), [product, sales, plus customer delivery](../product-sales-customer-delivery/sales.feature), [projects, assets, plus operations](../projects-assets-operations/project-lead.feature), [workflow plus integrations](../workflow-and-integrations/requester.feature).

See the [tag system](./tags.md), [source register](./source-register.md), plus [cross-cutting edge-case register](./edge-case.md).

## Worker plus jurisdiction dimensions

Keep these dimensions separate in every process record:

- **Occupation:** tasks plus duties. Use an established occupational classification when needed. [ILO ISCO-08](https://isco.ilo.org/en/isco-08/)
- **Employment status:** the relationship through which work is performed. It is not determined by job title alone. [ILO ICSE-18](https://www.ilo.org/publications/international-classification-status-employment-icse-18-manual)
- **Engagement model:** direct employment, employer-of-record arrangement, contracting, or another locally defined model.
- **Jurisdiction plus legal entity:** record work location, employing or contracting entity, plan type, plus relevant tax year.
- **Operational context:** role, department, manager, start date, compensation, access, plus system permissions.

## Shortcomings plus next research steps

This is a broad discovery map, not a complete inventory. Coverage does not yet include workforce planning, engagement plus wellbeing, complete offboarding, enterprise strategy, risk plus resilience, or organization-wide knowledge plus change. Payroll plus tax examples currently emphasize U.S. sources; other jurisdictions need more research.

Use the [cross-cutting edge-case register](./edge-case.md) plus each section's `edge-case.md` to record unknowns plus research actions. Check the [section source notes](./source-register.md) for citations. Keep user behavior, processing handoffs, jurisdictional duties, failures, plus open questions separate.
