@ui @auth-integration
Feature: Request time off from the employee dashboard
  A verified employee account linked to a provisioned workforce profile can submit a real request and read its saved status.

  @id-dashboard-004 @draft @needs-human-validation @category-supporting
  Scenario: Submit a time-off request and see it awaiting review
    Given a verified provider account is linked to an employee profile with paid time-off access
    When I open my linked employee dashboard
    Then I see the live employee dashboard
    And I can request time off using the "paid-time-off" policy
    When I submit a paid time-off request for April 12 and 13, 2027
    Then I see confirmation that my request was submitted for review
    When I return to my dashboard
    Then my requests show April 12 and 13, 2027, with review pending
