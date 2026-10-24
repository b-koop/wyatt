@ui @skip
Feature: Sign in to Wyatt
  The `/login` route lets a person create a Wyatt account or start a sign-in attempt using a configured identity provider.
  After sign-up, the person can create an organization or join an existing one through its access process.
  Provider credentials and identity claims are handled by the authentication boundary, not by the page.

  @id-auth-001 @draft @category-core @auth @needs-human-validation
  Scenario: Open the login route
    Given I am not signed in
    When I open `/login`
    Then I see the available sign-in providers
    And I can choose GitHub or Discord

  @id-auth-002 @draft @category-core @auth @needs-human-validation
  Scenario: Start sign-in with a configured provider
    Given I am viewing the login route
    When I choose a configured sign-in provider
    Then I am redirected to that provider to authenticate
    And Wyatt does not receive my provider password

  @id-auth-003 @draft @category-core @auth @needs-human-validation
  Scenario: Return from a successful provider sign-in
    Given I started sign-in with a configured provider
    When the provider confirms my identity and returns me to Wyatt
    Then Wyatt creates or authenticates my provider account
    And Wyatt grants organization-scoped access only after matching my account to the organization resolved for this host
    And I continue to the intended destination or the onboarding step required by my account state

  @id-auth-004 @draft @category-core @auth @needs-human-validation
  Scenario: Provider sign-in is declined or cancelled
    Given I started sign-in with a configured provider
    When I decline authorization or cancel the provider flow
    Then I do not gain a signed-in session
    And I see a clear way to try again

  @id-auth-005 @draft @category-core @auth @needs-human-validation
  Scenario: Provider sign-in cannot be completed
    Given I started sign-in with a configured provider
    When the provider returns an error or the callback cannot be validated
    Then I do not gain a signed-in session
    And I see a recoverable sign-in error without secrets or provider tokens

  @id-auth-006 @draft @category-core @auth @needs-human-validation
  Scenario: A provider is not configured
    Given a sign-in provider is not configured for this Wyatt deployment
    When I open the login route
    Then that provider is not offered as an available sign-in choice

  @id-auth-007 @draft @category-core @auth @needs-human-validation
  Scenario: Reject a signed-in identity for another organization
    Given I started sign-in from an organization-specific Wyatt host
    When the returned identity is bound to a different organization
    Then Wyatt rejects the session for this host
    And I see a sign-in error that does not disclose another organization's information

  # Superseded by AUTH-012 under DEC-0002; retained to preserve scenario history.
  @id-auth-008 @superseded @category-core @auth
  Scenario: Reject an identity that does not meet account eligibility rules
    Given the earlier policy required a pre-provisioned account or invitation
    When I complete sign-in with GitHub or Discord without either
    Then Wyatt does not create an account or issue a session

  @id-auth-009 @accepted @category-core @auth
  Scenario: Explicitly link a provider identity when verified emails do not match
    Given I am signed in to my existing Wyatt account
    And I start linking an unlinked GitHub or Discord identity
    When the provider does not return the same verified email as my Wyatt account
    Then Wyatt links the provider identity only after I complete the explicit linking flow
    And the provider identity authenticates as my existing Wyatt account

  @id-auth-010 @superseded @category-core @auth
  Scenario: Reject a person who has neither a provisioned account nor an invitation
    Given my provider identity is not linked to a pre-provisioned Wyatt account
    And I do not have a valid Wyatt invitation
    When I complete sign-in with GitHub or Discord
    Then Wyatt does not create an account or issue a session
    And I am told to contact my organization's administrator

  # Superseded by the post-sign-up join behavior in AUTH-015 under DEC-0003.
  @id-auth-011 @superseded @category-core @auth
  Scenario: Sign in by redeeming a valid invitation
    Given I have a valid Wyatt invitation for an organization
    When I authenticate with GitHub or Discord and redeem the invitation
    Then Wyatt associates the provider identity with the invited account in that organization
    And I receive a session only for that organization

  @id-auth-012 @accepted @category-core @auth
  Scenario: Create a Wyatt account with a social provider
    Given I do not already have a Wyatt account for this provider identity
    And the provider email does not match an existing Wyatt account as verified
    When I choose to sign up with GitHub or Discord
    Then Wyatt creates an account for my provider identity

  @id-auth-013 @accepted @category-core @auth
  Scenario: Choose whether to create or join an organization
    Given I have signed up with GitHub or Discord
    And I do not yet belong to a Wyatt organization
    When I continue from account creation
    Then I can choose to create a new organization or join an existing one

  @id-auth-014 @accepted @category-core @auth
  Scenario: Become the first administrator of a new organization
    Given I have signed up with GitHub or Discord
    And I do not yet belong to a Wyatt organization
    And I have a verified contact email address
    When I create a new organization
    Then Wyatt creates an organization for that organization
    And I become its initial administrator
    And my session is scoped to that organization

  @id-auth-017 @accepted @category-core @auth
  Scenario: Verify a contact email before creating an organization
    Given I have signed up with GitHub or Discord
    And I do not yet belong to a Wyatt organization
    And I do not have a verified contact email address
    When I choose to create a new organization
    Then Wyatt asks me to provide and verify a contact email address
    And Wyatt does not create the organization until that email is verified
    When I verify the contact email address
    Then I can continue creating the organization

  @id-auth-015 @accepted @category-core @auth
  Scenario: Join an existing organization with authorization
    Given I have signed up with GitHub or Discord
    And I do not yet belong to a Wyatt organization
    And I have a verified contact email address
    When I join an existing organization with a valid invitation or administrator approval
    Then Wyatt associates my account with that organization
    And my session is scoped to that organization

  @id-auth-018 @accepted @category-core @auth
  Scenario: Verify a contact email before joining an organization
    Given I have signed up with GitHub or Discord
    And I do not yet belong to a Wyatt organization
    And I do not have a verified contact email address
    When I try to join an existing organization
    Then Wyatt asks me to provide and verify a contact email address
    And Wyatt does not associate my account with the organization until that email is verified
    When I verify the contact email address
    Then I can continue with the invitation or administrator approval process

  @id-auth-019 @draft @category-core @auth @needs-human-validation
  Scenario: Complete the organization creation form
    Given I have signed up with GitHub or Discord
    And I have a verified contact email address
    And I do not yet belong to a Wyatt organization
    When I choose to create an organization
    Then Wyatt shows me an organization creation form
    And the form asks for the organization name, primary operating jurisdiction, and organization type
    And Wyatt shows the setup subflow for the selected organization type
    And the form explains which additional legal or billing details are required for that jurisdiction and enabled services
    When I submit the required organization details
    Then Wyatt creates the organization and makes me its initial administrator

  @id-auth-016 @accepted @category-core @auth
  Scenario: Automatically link a provider identity with a matching verified email
    Given I already have a Wyatt account with a verified email address
    And I sign in with an unlinked GitHub or Discord identity
    When the provider returns that same email address as verified
    Then Wyatt links the provider identity to my existing account
    And I receive a session for that existing account
