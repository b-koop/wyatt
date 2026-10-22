@lifecycle_change @worker_unknown @platform_workforce
Feature: Request a change to work location
  A worker reports intended work locations plus dates; the organization assesses consequences before confirming any arrangement. This generic workflow does not promise a provider service or legal outcome. See the [capability map](../hr-erp/classification-map.md), [tags](../hr-erp/tags.md), [source register](../hr-erp/source-register.md).

  @actor_worker @process_work_authorization @operation_create @condition_country_specific @jurisdiction_unknown @evidence_domain_reference @coverage_suggested
  Scenario: Request permission to work temporarily from another country
    # Sources: UK employee guidance (UK scope only) https://www.gov.uk/working-abroad/working-abroad-for-uk-employer ; EU social-security coordination (EU scope only) https://employment-social-affairs.ec.europa.eu/policies-and-activities/moving-working-europe/eu-social-security-coordination/which-rules-apply-you_en
    Given a worker has an existing work arrangement, with plans to work physically from another country for stated dates
    When the worker submits the destination, dates, plus expected work pattern for review
    Then the request shows that it awaits organizational, qualified local review; the worker is told not to treat it as permission to work from that location.

  @actor_worker @process_work_authorization @operation_update @condition_effective_date @jurisdiction_unknown @evidence_domain_reference @coverage_suggested
  Scenario: Correct the dates or location in a pending mobility request
    # Sources: UK employee guidance (UK scope only) https://www.gov.uk/working-abroad/working-abroad-for-uk-employer ; EU social-security coordination (EU scope only) https://employment-social-affairs.ec.europa.eu/policies-and-activities/moving-working-europe/eu-social-security-coordination/which-rules-apply-you_en
    Given a mobility request is pending; the worker's planned dates or physical work location changes
    When the worker submits corrected details
    Then the pending review shows corrected details, preserving prior request history; affected reviewers are asked to reassess their decisions.

  @actor_worker @process_work_authorization @operation_notify @condition_required @jurisdiction_unknown @evidence_domain_reference @coverage_suggested
  Scenario: Ask for help when a mobility request has no status
    # Sources: UK employee guidance (UK scope only) https://www.gov.uk/working-abroad/working-abroad-for-uk-employer ; ILO Recommendation No. 198 https://www.ilo.org/resource/other/r198-employment-relationship-recommendation-2006
    Given a worker has submitted a cross-border work request, with no status update received
    When the worker asks for an update
    Then the request is linked to a responsible organizational contact for follow-up; no legal conclusion or approval is implied by the status request.
