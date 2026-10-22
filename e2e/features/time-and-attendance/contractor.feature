@lifecycle_active_work @worker_contractor
Feature: Contractor schedules, recorded time
  These scenarios describe possible contract administration, not employee entitlements or guaranteed platform behavior.

  @important
  @actor_contractor @process_workforce_planning @operation_review @platform_generic @coverage_suggested
  Scenario: Review agreed work schedule
    Given a contractor has an agreed work schedule or availability window
    When the contractor reviews the current schedule
    Then the contractor can see the applicable dates, including assigned work periods
    # Whether work is scheduled or time is tracked depends on the agreement, as well as the actual working arrangement. Occupation alone does not determine status. [ILO ICSE-18](https://www.ilo.org/publications/international-classification-status-employment-icse-18-manual)

  @actor_contractor @process_timekeeping @operation_create @platform_generic @coverage_suggested
  Scenario: Submit time against an agreed engagement
    Given the contractor's agreement requires time reporting
    When the contractor submits time for the agreed period
    Then the contractor can see its review status, including any requested correction
    # Do not infer employee wage, overtime, leave, or timekeeping rules from a contractor label. Status depends on applicable jurisdiction-specific tests. [U.S. DOL Fact Sheet 13](https://www.dol.gov/agencies/whd/fact-sheets/13-flsa-employment-relationship); [ILO ICSE-18](https://www.ilo.org/publications/international-classification-status-employment-icse-18-manual)

  # Generic correction process only; correction rights depend on engagement terms, alongside applicable law. [ILO ICSE-18](https://www.ilo.org/publications/international-classification-status-employment-icse-18-manual)
  @actor_contractor @process_timekeeping @operation_update @platform_generic @coverage_suggested
  Scenario: Correct a submitted time record
    Given a contractor identifies a missing or incorrect submitted time record
    When the contractor requests a correction under the engagement process
    Then the contractor can see whether the correction was accepted or needs more information
  # And correction ownership, deadlines, payment impacts remain open questions; applicable agreement or law may affect payment impacts.
