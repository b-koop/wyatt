# Tag system for generic HR/ERP research

Use tags as separate facets. Each tag classifies a process, worker, actor, platform category, jurisdiction, source type, or evidence status.

## Tag format

Use lowercase snake case with one axis prefix: `@axis_value`. `@important` marks a major normal-use path, and `@out-of-scope` marks behavior excluded from the current delivery scope. Use only the facet values listed below plus these two tags. Tags sort scenarios; they do not replace source links or imply plan coverage.

## Facets

| Prefix | What it classifies | Example values |
|---|---|---|
| `lifecycle_` | Relationship phase | `attraction`, `recruitment`, `preboarding`, `onboarding`, `active_work`, `change`, `offboarding`, `alumni` |
| `worker_` | Worker subject or engagement category | `employee`, `contractor`, `eor_employee`, `unknown` |
| `actor_` | Person or group taking the action | `worker`, `contractor`, `candidate`, `recruiter`, `manager`, `people_ops`, `payroll`, `it_admin`, `approver`, `requester`, `receiver`, `supplier`, `customer`, `buyer`, `warehouse`, `production_ops`, `sales`, `system`, `external_authority` |
| `platform_` | Generic system category, not a vendor or product | `hris`, `workforce`, `payroll`, `erp`, `generic`, `unknown` |
| `process_` | Business capability area | `workforce_planning`, `recruitment`, `hiring`, `onboarding`, `workforce_record`, `agreement`, `identity`, `work_authorization`, `payroll`, `compensation`, `benefits`, `leave`, `holiday`, `timekeeping`, `retirement`, `tax_document`, `contract_lifecycle`, `time_zone`, `access`, `equipment`, `training`, `performance`, `employee_relations`, `wellbeing`, `analytics`, `approval`, `documents`, `communication`, `finance`, `procurement`, `supply_chain`, `inventory`, `manufacturing`, `order_management`, `sales`, `projects`, `compliance`, `workflow` |
| `operation_` | Domain action | `create`, `update`, `review`, `sign`, `approve`, `reject`, `cancel`, `assign`, `verify`, `notify`, `complete`, `provision`, `receive`, `reconcile`, `fulfill`, `ship`, `pay`, `invoice`, `transfer`, `terminate`, `export`, `accrue`, `deduct`, `file`, `amend`, `track`, `withdraw` |
| `jurisdiction_` | Explicit country or region | `us`, `us_ca`, `gb`, `unknown` |
| `condition_` | Relevant condition | `required`, `conditional`, `permission_limited`, `country_specific`, `effective_date` |
| `outcome_` | Observable result or state | `pending`, `complete`, `blocked`, `rejected`, `denied`, `cancelled`, `expired`, `unknown` |
| `evidence_` | Source type | `regulation`, `government_guidance`, `standard`, `domain_reference`, `user_report`, `unknown` |
| `coverage_` | Evidence status for the documented claim | `confirmed`, `partial`, `unknown`, `suggested` |

## Tag rules

1. Use `@platform_` only to identify a broad system category. Never use it to imply that a named package includes a capability.
2. Use `@coverage_suggested` for candidate workflows that need product evidence.
3. Use `@coverage_partial` when a source supports only part of a flow or leaves important steps unknown.
4. Use `@coverage_confirmed` only for a claim supported by a cited source within its stated scope.
5. Add jurisdiction tags when a rule or claim depends on a country. Use `@jurisdiction_unknown` when research has not established it.
6. Do not use a source tag as proof of a legal duty. Cite the regulator or law beside the claim.
7. Keep occupation separate from employment status. A job title does not determine a worker's legal status. [ILO ISCO-08](https://isco.ilo.org/en/isco-08/); [ILO ICSE-18](https://www.ilo.org/publications/international-classification-status-employment-icse-18-manual)
8. Use `@important` only for a representative major normal-use path whose failure would block ordinary use or trigger immediate serious user complaints. Do not use it for edge cases alone.
9. Use `@out-of-scope` for scenarios explicitly excluded from the current delivery. It is independent of `@coverage_*`: a scenario can remain documented with unknown evidence while being out of scope. Do not apply it to the generic U.S. contractor onboarding stub, which remains in scope.


## Example

```gherkin
@lifecycle_active_work @worker_employee @platform_workforce
Feature: Record working time

  @actor_worker @process_timekeeping @operation_create @evidence_domain_reference @coverage_suggested
  Scenario: Submit work time for review
    Given a worker has a scheduled shift
    When the worker submits the recorded hours
    Then a reviewer can check the submitted time
```

The scenario is a generic process candidate. It does not claim that a particular paid suite provides this flow.

See the [capability map](./classification-map.md). See the [source register](./source-register.md).
