@ui
Feature: Review a workspace equipment request from the dashboard
  A workspace administrator can find the equipment requests assigned to them and see what needs a decision.

  @id-dashboard-001 @draft @needs-human-validation @category-supporting
  Scenario: Open an equipment request awaiting my approval
    Given I am signed in as a workspace administrator in "Harbor Works"
    And an equipment request for two laptops is assigned to me for approval
    And a separate equipment request is awaiting approval in another workspace
    When I open my dashboard
    Then my approval queue shows the assigned laptop request as awaiting approval
    And the other workspace's request is absent from my approval queue
    When I open the assigned laptop request
    Then I see the requested equipment, the requesting team, and the pending decision
