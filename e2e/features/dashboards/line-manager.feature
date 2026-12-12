@ui @auth-integration
Feature: Decide a team time-off request from the dashboard
  A line manager can act on time-off requests assigned to them and see the result in their work queue.

  @id-dashboard-003 @draft @needs-human-validation @category-supporting
  Scenario: Approve an assigned time-off request
    Given I am signed in as a line manager in "Harbor Works"
    And a pending time-off request is assigned to me to decide
    And another employee's time-off request is assigned to a different approver
    When I open my line manager dashboard
    Then my team requests show the assigned time-off request as pending
    And the request assigned to a different approver is absent from my team requests
    When I open and approve the assigned request
    Then I see confirmation that the request was approved
    And that request no longer appears in my pending queue
