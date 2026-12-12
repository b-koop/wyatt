@ui @auth-integration
Feature: Review new starter paperwork from the dashboard
  An HR administrator can identify the onboarding work assigned to them and see what each starter still needs.

  @id-dashboard-002 @draft @needs-human-validation @category-supporting
  Scenario: Find paperwork awaiting my review for a new starter
    Given I am signed in as an HR administrator in "Harbor Works"
    And I am assigned to review a new starter's submitted paperwork
    And another starter's case is outside my granted scope
    When I open my HR dashboard
    Then my onboarding review queue shows the assigned new starter's paperwork as awaiting review
    And the out-of-scope case is absent from that queue
    When I open the assigned case
    Then I see the submitted and outstanding paperwork for that starter
