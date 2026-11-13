@app_shell
Feature: App shell
  The root route is the dashboard entry. Tracking lists each domain area and uses the active organization's theme.

  Scenario: Dashboard is the main app entry
    Given I open the home page
    Then I see the "Dashboard" heading
    And I see a link to sign in
    And I see a link to tracking

  Scenario: Every domain area is listed
    Given I open the tracking page
    Then I see the "Wyatt" heading
    And I see one card for each domain folder in the features

  Scenario: Buttons use the organization's accent colour
    Given I open the tracking page
    Then the organization theme sets the accent colour
    And the "Primary" button background is the accent colour

  Scenario: Dark scheme follows the system preference
    Given my system prefers a dark colour scheme
    When I open the tracking page
    Then the page uses the dark scheme
    And the page background is the canvas colour
