@ui
Feature: Decide a team time-off request from the dashboard
  A line manager can act on time-off requests assigned to them and see the result in their work queue.

  @id-dashboard-003 @draft @needs-human-validation @category-supporting
  Scenario: Approve an assigned time-off request
    Given I am signed in as a line manager in "Harbor Works"
    And a direct report's time-off request is pending and assigned to me to decide
    And a different team's time-off request is outside my granted scope
    When I open my dashboard
    Then my team requests show the assigned time-off request as pending
    And the other team's request is absent from my team requests
    When I open and approve the assigned request
    Then I see confirmation that the request was approved
    And that request no longer appears in my pending queue
