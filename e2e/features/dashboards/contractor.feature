@ui @auth-integration
Feature: Resume onboarding from the contractor dashboard
  A contractor can find the onboarding work assigned to their engagement and resume the next outstanding task.

  @id-dashboard-005 @draft @needs-human-validation @category-supporting
  Scenario: Open outstanding engagement documents from my dashboard
    Given I am signed in as a contractor with an active onboarding engagement at "Harbor Works"
    And reviewing my assigned engagement document references is an outstanding task
    And a different contractor has an outstanding task for their own engagement
    When I open my contractor dashboard
    Then my onboarding checklist shows my document review as outstanding
    And the other contractor's task is absent from my checklist
    When I open my document review task
    Then I see my assigned document references and the instructions for reviewing them
    And opening the task leaves it outstanding
