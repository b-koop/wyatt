@ui
Feature: Sign in with a test account
  Developers can enter the Wyatt shell with a test identity for a particular role.

  Scenario Outline: Enter the app as a <role>
    Given I am signed in with the "<role>" test account
    Then I see the "Wyatt" heading
    When I reload the app
    Then I am signed in as "<email>" with the "<role>" role

    Examples:
      | role                    | email                      |
      | Workspace administrator | workspace-admin@wyatt.test |
      | HR administrator        | hr-admin@wyatt.test        |
      | Line manager            | line-manager@wyatt.test    |
      | Employee                | employee@wyatt.test        |
      | Contractor              | contractor@wyatt.test      |

  Scenario: Signing out clears the test account
    Given I am signed in with the "Employee" test account
    When I sign out of the test account
    And I open the dashboard
    Then I see the "Sign in required" heading
