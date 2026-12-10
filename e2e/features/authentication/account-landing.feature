@ui @auth
Feature: Signed-in account landing
  Draft proposal for what the five development test roles see after sign-in.

  # These are proposal fixtures, not current production roles or grants. The dev
  # test accounts currently contain only an id, role label, and email; they do
  # not establish organization, team, profile, task, or permission relationships.
  # "Customer" is a commerce-domain actor, not one of the current sign-in accounts.
  # The dashboard sections, example items, and support labels below are proposals;
  # the real role-to-permission mapping and exact copy need product validation.
  # The ungranted-item assertion covers dashboard display only; service-level
  # authorization requires a separate contract and readback.
  # This file is nested so draft UI scenarios do not fail root-level UI generation.
  # The service project skips these unmapped steps; they are not browser-test evidence.
  @id-auth-028 @draft @needs-human-validation @category-supporting
  Scenario Outline: Show the account's configured work on its signed-in dashboard
    Given I open the home page
    And the synthetic "<role>" account has an authorized dashboard section "<section>"
    And the synthetic "<role>" account has assigned item "<item>" with status "<status>" and next action "<next_action>"
    And another account owns the item "<restricted_item>" and the synthetic "<role>" account has no grant to it
    When I follow the "Sign in" account entry action
    And I choose the "<role>" test account
    When I open the dashboard
    Then I see the "<section>" section
    And I see "<item>" with status "<status>" and next action "<next_action>"
    And I do not see "<restricted_item>"

    Examples:
      | role                    | section               | item                                  | status  | next_action                    | restricted_item                     |
      | Workspace administrator | Workspace setup       | Review workspace setup                | pending | Open the assigned setup item   | Another organization's worker case  |
      | HR administrator        | People Operations     | Review assigned people work           | pending | Open the assigned review       | A worker case outside granted scope |
      | Line manager            | Team actions          | Review assigned team request          | pending | Open the assigned request      | A worker outside the configured team|
      | Employee                | My work               | Review my profile                     | pending | Open my profile                | Another employee's profile          |
      | Contractor              | Contractor onboarding | Review engagement start instructions | pending | Open onboarding instructions   | Another contractor's task           |

  @id-auth-029 @draft @needs-human-validation @category-supporting
  Scenario Outline: Explain when a signed-in account has no assigned dashboard work
    Given I open the home page
    And the synthetic "<role>" account has no items in its authorized dashboard sections
    And the synthetic "<role>" account's configured help route is "<help_route>"
    When I follow the "Sign in" account entry action
    And I choose the "<role>" test account
    When I open the dashboard
    Then I see that no work is assigned to this account
    And I see the configured help route "<help_route>"
    And I do not see work assigned to another account

    Examples:
      | role                    | help_route                   |
      | Workspace administrator | Configured workspace help    |
      | HR administrator        | Configured People Ops help   |
      | Line manager            | Configured manager help      |
      | Employee                | Configured employee help     |
      | Contractor              | Configured engagement help   |
