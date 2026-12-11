@ui
Feature: Request time off from the employee dashboard
  An employee can submit time off and see where their own request stands.

  @id-dashboard-004 @draft @needs-human-validation @category-supporting
  Scenario: Submit a time-off request and see it awaiting review
    Given I am signed in as an employee in "Harbor Works"
    And I am eligible to request paid time off for April 12 and 13, 2027
    When I start a time-off request from my dashboard
    And I submit a paid time-off request for April 12 and 13, 2027
    Then I see confirmation that my request was submitted for review
    When I return to my dashboard
    Then my requests show April 12 and 13, 2027, with review pending
