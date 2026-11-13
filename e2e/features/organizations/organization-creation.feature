Feature: Create an organization workspace
  Create a general organization workspace using only the accepted workspace name and primary operating jurisdiction.
  The workspace does not classify or certify legal formation, tax status, worker classification,
  or eligibility for a government program. Enabled services request justified jurisdiction-specific facts.

  Background:
    Given I have a Wyatt account with a verified contact email address
    And I do not yet belong to a Wyatt organization
    And I have chosen to create an organization

  @id-org-001 @draft @needs-human-validation @category-core @organization
  Scenario: Create a general workspace for a business without classifying its legal form
    Given I need a Wyatt workspace for business activity
    When I create a general organization workspace
    Then the form asks only for the workspace name and primary operating jurisdiction
    And Wyatt does not require or store a business-structure, tax-classification, EIN, or formation-document field for workspace creation
    And Wyatt explains that the workspace does not register or verify a legal entity
    When I submit the required workspace details
    Then Wyatt creates the organization workspace
    And I become its initial administrator

  @id-org-002 @draft @needs-human-validation @category-core @organization
  Scenario: Create a general workspace for a nonprofit without classifying its tax status
    Given I need a Wyatt workspace for nonprofit activity
    When I create a general organization workspace
    Then the form asks only for the workspace name and primary operating jurisdiction
    And Wyatt does not require or store nonprofit form, tax-exemption status, or IRS determination evidence for workspace creation
    And Wyatt explains that workspace creation does not establish tax-exempt status
    When I submit the required workspace details
    Then Wyatt creates the organization workspace
    And I become its initial administrator

  @id-org-003 @draft @needs-human-validation @category-core @organization
  Scenario: Create a general workspace for public-sector activity without procurement classification
    Given I need a Wyatt workspace for public-sector activity
    When I create a general organization workspace
    Then the form asks only for the workspace name and primary operating jurisdiction
    And Wyatt does not require an agency, department, or procurement identifier for workspace creation
    When I submit the required workspace details
    Then Wyatt creates the organization workspace
    And I become its initial administrator

  @id-org-004 @draft @needs-human-validation @category-core @organization
  Scenario: Create a general workspace without an organization-type classification
    Given I need a Wyatt workspace for an organization not otherwise described
    When I create a general organization workspace
    Then the form asks only for the workspace name and primary operating jurisdiction
    And Wyatt does not require or store an organization-type label or description for workspace creation
    When I submit the required workspace details
    Then Wyatt creates the organization workspace
    And I become its initial administrator

  @id-org-005 @draft @needs-human-validation @category-core @organization
  Scenario: Collect legal or tax details only for a configured service requirement
    Given an enabled service has an approved jurisdiction-specific legal or tax information requirement
    When the service explains the purpose and requests the required information
    Then Wyatt collects only the fields justified for that service and jurisdiction
    And Wyatt restricts access to sensitive tax and identity information
    And Wyatt does not infer worker classification from the organization type or a user's selection alone
    And the service identifies the authorized reviewer and correction path
