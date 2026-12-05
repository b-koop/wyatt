@ui @lifecycle_onboarding @worker_contractor
Feature: Review a contractor onboarding reminder
  Administrators review a reminder before choosing to send it.
  # Delegated MVP default: docs/decisions/DEC-0013-researched-mvp-defaults-and-reminder-preview.md
  # Sending and task ownership: onboarding/contractor.feature ONBOARDING-009–011.

  @id-onboarding-012 @reviewed @category-supporting @actor_people_ops @operation_notify
  Scenario: Review a contractor reminder before sending
    Given Riley has unfinished onboarding tasks assigned to Riley
    And an administrator is authorized to send Riley an onboarding reminder
    When the administrator prepares Riley's reminder from Riley's onboarding checklist
    Then Wyatt shows Riley's name and the intended recipient email address
    And Wyatt shows the prefilled reminder message for review
    And the message identifies only Riley's unfinished assigned tasks
    And the reminder message is read-only
    And Wyatt offers Send and Cancel
    And Wyatt has not queued a reminder email

  @id-onboarding-013 @reviewed @category-supporting @actor_people_ops @operation_notify
  Scenario: Cancel a prepared contractor reminder
    Given an authorized administrator is reviewing Riley's prepared onboarding reminder
    When the administrator cancels the reminder
    Then Wyatt does not queue a reminder email
    And Riley's onboarding progress remains unchanged
