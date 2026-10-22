@lifecycle_change @worker_unknown @platform_workforce
Feature: Scope a cross-border work arrangement
  People operations records work-location, engagement facts; then routes local questions for qualified review. These are generic workflow proposals, not claims about a service provider. See the [capability map](../hr-erp/classification-map.md), [tags](../hr-erp/tags.md), [source register](../hr-erp/source-register.md).

  @actor_people_ops @process_work_authorization @operation_create @condition_country_specific @jurisdiction_unknown @evidence_domain_reference @coverage_suggested
  Scenario: Route a proposed new-country work arrangement for local review
    # Sources: ILO Recommendation No. 198 https://www.ilo.org/resource/other/r198-employment-relationship-recommendation-2006 ; UK employer guidance (UK scope only) https://www.gov.uk/guidance/paying-employees-working-abroad
    Given a proposed work arrangement identifies the worker, engagement model, employing or contracting entity, destination, work location, plus intended dates
    When people operations records the arrangement for review
    Then the record shows reported facts, jurisdictions needing assessment, unresolved questions; it routes payroll, tax, social-security, immigration, employment questions to qualified owners, without presenting the arrangement as legally approved.

  @actor_people_ops @process_compliance @operation_review @condition_country_specific @jurisdiction_unknown @evidence_domain_reference @coverage_suggested
  Scenario: Pause an arrangement while the legal employer or engagement model is unknown
    # Sources: ILO Recommendation No. 198 https://www.ilo.org/resource/other/r198-employment-relationship-recommendation-2006 ; ILO ICSE-18 https://www.ilo.org/publications/international-classification-status-employment-icse-18-manual
    Given a proposed arrangement has no confirmed legal employer or locally appropriate engagement model
    When people operations reviews its readiness
    Then the arrangement remains blocked from being represented as ready to start; a qualified local reviewer is asked to assess the facts, including applicable classification tests.

  @actor_people_ops @process_work_authorization @operation_update @condition_effective_date @jurisdiction_unknown @evidence_domain_reference @coverage_suggested
  Scenario: Reassess a work-location change before its effective date
    # Sources: ILO Recommendation No. 198 https://www.ilo.org/resource/other/r198-employment-relationship-recommendation-2006 ; EU posted workers overview (EU scope only) https://employment-social-affairs.ec.europa.eu/policies-and-activities/moving-working-europe/working-another-eu-country/posted-workers_en
    Given an approved arrangement has an effective date; its planned work country or work pattern changes
    When people operations records the proposed change
    Then the earlier review is marked as needing reassessment; affected local payroll, tax, social-security, immigration, employment owners receive the change for review.

  @actor_people_ops @process_work_authorization @operation_notify @condition_required @jurisdiction_unknown @evidence_domain_reference @coverage_suggested
  Scenario: Recover when a local review handoff receives no response
    # Sources: ILO Recommendation No. 198 https://www.ilo.org/resource/other/r198-employment-relationship-recommendation-2006 ; UK employer guidance (UK scope only) https://www.gov.uk/guidance/paying-employees-working-abroad
    Given a proposed cross-border arrangement is awaiting a named local reviewer
    When the review response deadline passes without a decision
    Then the arrangement remains visibly pending, not treated as approved; the responsible people operations owner receives an escalation, with reassignment available.
