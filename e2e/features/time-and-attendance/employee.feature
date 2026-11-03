@lifecycle_active_work @worker_employee
Feature: Employee schedules, time, time away
  These scenarios describe generic process candidates, not guaranteed platform behavior.

  # Capability taxonomy only; it does not establish a product workflow. [APQC Cross-Industry PCF](https://www.apqc.org/resource-library/resource-listing/apqc-process-classification-framework-pcf-cross-industry-pdf-13)
  @important
  @actor_worker @process_workforce_planning @operation_review @platform_generic @coverage_suggested @id-timekeeping-002 @accepted
  Scenario: Review a published schedule
    Given an employee has an assigned schedule
    When the employee reviews the schedule for a date range
    Then the employee can see assigned shifts with their effective dates
    # Schedule visibility, notifications, edit rights depend on organization policy; they remain product questions.

  @actor_worker @process_timekeeping @operation_create @platform_generic @coverage_suggested @id-timekeeping-001 @accepted
  Scenario: Record a worked shift
    Given an employee is expected to record worked time
    When the employee records a shift with start time, end time, any unpaid break
    Then the employee can review the entry, including its current status
    # U.S. FLSA recordkeeping rules require accurate hours for covered non-exempt workers but do not prescribe this workflow. [U.S. DOL Fact Sheet 21](https://www.dol.gov/agencies/whd/fact-sheets/21-flsa-recordkeeping)

  @actor_worker @process_timekeeping @operation_update @platform_generic @coverage_partial @id-timekeeping-004 @accepted
  Scenario: Request a correction to an existing time record
    Given an employee has submitted a time record with incorrect shift values
    When the employee requests new start and end times and an unpaid break with a reason
    Then the employee can see the proposed shift values and reason pending review while the submitted time record remains unchanged
    # Missing, duplicate, and late records use separate scenarios; reviewer decisions are covered by the approver flow.

  @actor_worker @process_leave @operation_create @platform_generic @coverage_suggested
  Scenario: Request time away
    Given an employee wants time away on specified dates
    When the employee submits a request under the applicable policy
    Then the employee can see the request status, including any decision or request for information
    # A request process is not proof of an entitlement or a legal approval rule. [CIPD annual leave guidance](https://www.cipd.org/en/knowledge/guides/annual-leave/)

  # Generic leave-policy context only; it does not establish an entitlement or approval workflow. [CIPD annual leave guidance](https://www.cipd.org/en/knowledge/guides/annual-leave/)
  @actor_worker @process_leave @operation_review @platform_generic @coverage_suggested
  Scenario: Review a denied time-away request
    Given an employee has received a decision denying requested time away
    When the employee reviews the decision
    Then the employee can see the decision, including any stated reason or next review route
    # Whether reasons, appeals, or alternative dates are required depends on policy under the applicable jurisdiction; do not assume a universal rule.
 
  @actor_worker @process_holiday @operation_review @platform_generic @coverage_unknown
  Scenario: Check dates marked as public holidays
    Given an employee needs to plan work or time away around a public holiday
    When the employee reviews the applicable holiday calendar
    Then the employee can see which dates are marked as holidays, including whether those dates affect the employee's schedule
    # Calendar source, holiday observance, pay, schedule effects depend on applicable local rules; no universal behavior is established. [CIPD annual leave guidance](https://www.cipd.org/en/knowledge/guides/annual-leave/)
    # The cited professional guidance is not a legal source or evidence of product behavior.


  @actor_worker @process_timekeeping @process_time_zone @operation_review @platform_generic @coverage_partial
  Scenario: Review a shift near a time-zone change
    Given an employee records a shift near a time-zone or daylight-saving transition
    When the employee reviews the recorded shift
    Then the displayed times, elapsed hours follow the confirmed organization policy
    # U.S. DOL guidance does not set a universal timekeeping method or timezone implementation. [U.S. DOL Fact Sheet 21](https://www.dol.gov/agencies/whd/fact-sheets/21-flsa-recordkeeping)
