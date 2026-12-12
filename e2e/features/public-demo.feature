@ui
Feature: Try Wyatt without an account
  Scenario: Follow a sample request across two roles
    Given I open the home page
    When I open the public demo
    Then I see the example workspace at a mobile width
    When I submit and approve the sample time-off request
    Then the employee sees the approval
    And I can explore the other demo roles and restart
