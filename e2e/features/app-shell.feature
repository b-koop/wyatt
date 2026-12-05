@app_shell
Feature: App shell
  The root route introduces Wyatt to public visitors. Tracking lists each domain area and uses the active organization's theme.

  Scenario: Public home introduces Wyatt and offers the main entry paths
    Given I open the home page
    Then I see the "A clearer home for people operations." heading
    And I see a link to create a workspace
    And I see a link to sign in
    And I see a link to tracking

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

  Scenario Outline: Product links open their destination pages
    Given I open the home page
    When I follow the "<entry>" product link
    Then I see the "<heading>" heading

    Examples:
      | entry                 | heading                                     |
      | Tracking              | Wyatt                                       |
      | Explore product areas | Make the way you work your advantage.       |

  Scenario: Customization link scrolls to workspace customization details
    Given I open the home page
    When I follow the customization link
    Then I see the customization details in the viewport

  Scenario: Every domain area is listed
    Given I open the tracking page
    Then I see the "Wyatt" heading
    And I see one card for each domain folder in the features

  Scenario: Tracking page has a clear way back to the public home
    Given I open the tracking page
    When I follow the link to the public home
    Then I see the "A clearer home for people operations." heading

  Scenario: Buttons use the organization's accent colour
    Given I open the tracking page
    Then the organization theme sets the accent colour
    And the "Primary" button background is the accent colour

  Scenario: Dark scheme follows the system preference
    Given my system prefers a dark colour scheme
    When I open the tracking page
    Then the page uses the dark scheme
    And the page background is the canvas colour
