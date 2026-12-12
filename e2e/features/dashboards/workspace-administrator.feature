@ui @auth-integration
Feature: Review a workspace equipment request from the dashboard
  An equipment reviewer can find the equipment requests assigned to them and see what needs a decision.

  @id-dashboard-001 @draft @needs-human-validation @category-supporting
  Scenario: Open an equipment request awaiting my approval
    Given I am signed in as a scoped equipment reviewer in "Harbor Works"
    And an equipment request for two laptops is assigned to me for approval
    And a separate equipment request is awaiting approval in another workspace
    When I open my equipment reviewer dashboard
    Then my equipment approval queue shows the assigned laptop request as awaiting approval
    And the other workspace's request is absent from my equipment approval queue
    When I open the assigned laptop request
    Then I see the laptop request equipment, requesting team, and pending decision
