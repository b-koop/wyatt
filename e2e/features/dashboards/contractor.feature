@ui
Feature: Resume onboarding from the contractor dashboard
  A contractor can find the onboarding work assigned to their engagement and resume the next outstanding task.

  @id-dashboard-005 @draft @needs-human-validation @category-supporting
  Scenario: Open outstanding engagement documents from my dashboard
    Given I am signed in as a contractor with an active onboarding engagement at "Harbor Works"
    And reviewing my engagement documents is an outstanding task assigned to me
    And a different contractor has an outstanding task for their own engagement
    When I open my dashboard
    Then my onboarding checklist shows my document review as outstanding
    And the other contractor's task is absent from my checklist
    When I open my document review task
    Then I see my engagement documents and the instructions for reviewing them
    And the task still shows as outstanding until I complete the required review
