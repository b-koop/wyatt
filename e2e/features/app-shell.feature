@app_shell
Feature: App shell
  The root route introduces Wyatt and gives visitors a way to explore the product or access their account.

  Scenario: Public home introduces Wyatt and offers the main entry paths
    Given I open the home page
    Then I see the "A clearer home for people operations." heading
    And I see a link to create a workspace
    And I see a link to sign in
    And the internal tracking catalog is absent from the public home

  Scenario: Mobile navigation fits small screens and links are easy to tap and keyboard reachable
    Given I open the home page
    When I use small mobile viewports
    Then I can reach every main navigation link with the keyboard

  Scenario Outline: Account entry links open local account options
    Given I open the home page
    When I follow the "<entry>" account entry action
    Then I see the "Create a Wyatt account" heading

    Examples:
      | entry              |
      | Sign in            |
      | Create a workspace |

  Scenario: Explore Wyatt and start creating a workspace
    Given I open the home page
    When I follow the Explore product areas link
    Then I see the "Make the way you work your advantage." heading
    When I follow the "Create a workspace" account entry action
    Then I see the "Create a Wyatt account" heading
    And the workspace onboarding destination is preserved

  Scenario: Customization link scrolls to workspace customization details
    Given I open the home page
    When I follow the customization link
    Then I see the customization details in the viewport

  Scenario: The workspace entry action uses the accent colour
    Given I open the home page
    Then the create workspace action background is the accent colour

  Scenario: Dark scheme follows the system preference
    Given my system prefers a dark colour scheme
    When I open the home page
    Then the page uses the dark scheme
    And the page background is the canvas colour
