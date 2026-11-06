Feature: Create an organization workspace
  A person with a verified Wyatt contact email can create an organization workspace.
  The organization type selects a setup subflow; it does not certify legal formation,
  tax status, worker classification, or eligibility for a government program.

  Background:
    Given I have a Wyatt account with a verified contact email address
    And I do not yet belong to a Wyatt organization
    And I have chosen to create an organization

  @id-org-001 @draft @needs-human-validation @category-core @organization
  Scenario: Set up a for-profit business workspace
    When I select "For-profit business" as the organization type
    Then the form asks for the organization name and primary operating jurisdiction
    And Wyatt explains that the workspace is distinct from a registered legal entity
    And the form lets me optionally identify the business structure as sole proprietorship, partnership, LLC, corporation, cooperative, or other
    And Wyatt explains that this selection does not register or verify the legal business
    And Wyatt does not require an EIN or formation documents just to create a workspace
    When I submit the required workspace details
    Then Wyatt creates the organization workspace
    And I become its initial administrator

  @id-org-002 @draft @needs-human-validation @category-core @organization
  Scenario: Set up a nonprofit organization workspace
    When I select "Nonprofit organization" as the organization type
    Then the form asks for the organization name and primary operating jurisdiction
    And the form lets me optionally identify its organizational form and tax-exemption status
    And Wyatt explains that nonprofit organization and federal tax-exempt status are separate
    And Wyatt does not require an IRS determination letter just to create a workspace
    When I submit the required workspace details
    Then Wyatt creates the organization workspace
    And I become its initial administrator

  @id-org-003 @draft @needs-human-validation @category-core @organization
  Scenario: Set up a public-sector organization workspace
    When I select "Public-sector organization" as the organization type
    Then the form asks for the organization name and primary operating jurisdiction
    And it lets me optionally provide an agency or department name
    And Wyatt does not require a procurement identifier unless a contracting or billing feature needs it
    When I submit the required workspace details
    Then Wyatt creates the organization workspace
    And I become its initial administrator

  @id-org-004 @draft @needs-human-validation @category-core @organization
  Scenario: Set up another type of organization workspace
    When I select "Other organization" as the organization type
    Then the form asks for the organization name and primary operating jurisdiction
    And it asks me to describe the organization type
    And Wyatt explains that additional legal or billing details may be needed for specific services
    When I submit the required workspace details
    Then Wyatt creates the organization workspace
    And I become its initial administrator

  @id-org-005 @draft @needs-human-validation @category-core @organization
  Scenario: Collect legal or tax details only when an enabled service requires them
    Given my organization is setting up a service such as payroll or tax reporting
    When that service requires additional legal or tax details for the organization's jurisdiction
    Then Wyatt explains why each additional field is needed
    And Wyatt collects only the fields required for that service and jurisdiction
    And Wyatt restricts access to sensitive tax and identity information
    And Wyatt does not infer worker classification from the organization type or a user's selection alone
