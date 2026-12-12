@ui
Feature: Sign in with a test account
  Developers can enter the Wyatt shell with a test identity for a particular role.

  Scenario Outline: Enter the app as a <role>
    Given I open the home page
    When I follow the "Sign in" account entry action
    And I choose the "<role>" test account
    Then I see the "Wyatt" heading
    And I see the "<dashboard>" sample dashboard
    And the internal tracking catalog is absent from my dashboard
    When I reload the app
    Then I am signed in as "<email>" with the "<role>" role

    Examples:
      | role                    | email                      | dashboard            |
      | Workspace administrator | workspace-admin@wyatt.test | Workspace operations |
      | HR administrator        | hr-admin@wyatt.test        | People operations    |
      | Line manager            | line-manager@wyatt.test    | Team overview        |
      | Employee                | employee@wyatt.test        | My work              |
      | Contractor              | contractor@wyatt.test      | My engagement        |

  Scenario: Signing out clears the test account
    Given I open the home page
    When I follow the "Sign in" account entry action
    And I choose the "Employee" test account
    When I sign out of the test account
    And I open the dashboard
    Then I see the "Sign in required" heading
