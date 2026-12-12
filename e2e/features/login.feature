@ui @auth-integration-deferred
Feature: Sign in to Wyatt
  The `/login` route lets a person create a Wyatt account or start a sign-in attempt using a configured identity provider.
  After sign-up, the person can create an organization or join an existing one through its access process.
  Provider credentials and identity claims are handled by the authentication boundary, not by the page.

  The default UI project covers provider-choice and sign-up recovery with mocked auth endpoints. The separate auth-integration project runs selected real Better Auth journeys with local development OAuth and Mailpit.

  @auth-ui-only @id-auth-001 @mvp @accepted @category-core @auth
  Scenario: See and choose configured sign-in providers on Wyatt's login page
    Given I am not signed in
    When I visit the Wyatt login page
    Then I see the available sign-in providers
    And I can choose GitHub or Discord

  @auth-ui-only @id-auth-024 @accepted @category-core @auth
  Scenario: Show a retry message when sign-up cannot be started
    Given I am on the login page and sign-up cannot be started
    When I try to sign up with GitHub
    Then I see a retryable sign-up error
    And I can try signing up with GitHub again

  @id-auth-002 @mvp @accepted @category-core @auth
  Scenario: Authenticate with a configured provider without sharing my password
    Given I am viewing the login route
    When I choose a configured sign-in provider
    Then I am redirected to that provider to authenticate
    And Wyatt does not receive my provider password

  @id-auth-003 @mvp @accepted @category-core @auth
  Scenario: Return from a successful provider sign-in
    Given I started sign-in with a configured provider
    When the provider confirms my identity and returns me to Wyatt
    Then Wyatt creates or authenticates my provider account
    And Wyatt grants organization-scoped access only after matching my account to the organization resolved for this host
    And I continue to the intended destination or the onboarding step required by my account state

  @id-auth-004 @mvp @accepted @category-core @auth
  Scenario: Provider sign-in is declined or cancelled
    Given I started a sign-in attempt with a configured provider
    When I decline authorization or cancel the provider flow
    Then I do not gain a signed-in session
    And I see a clear way to try again

  @id-auth-005 @mvp @accepted @category-core @auth
  Scenario: Provider sign-in cannot be completed
    Given I started a sign-in attempt with a configured provider
    When the provider returns an error or the callback cannot be validated
    Then I do not gain a signed-in session
    And I see a recoverable sign-in error without secrets or provider tokens

  @id-auth-006 @accepted @category-core @auth
  Scenario: A provider is not configured
    Given a sign-in provider is not configured for this Wyatt deployment
    When I open the login route
    Then that provider is not offered as an available sign-in choice

  @id-auth-007 @mvp @accepted @category-core @auth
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

  @auth-integration @id-auth-012 @mvp @accepted @category-core @auth
  Scenario: Create a Wyatt account with a social provider
    Given I do not already have a Wyatt account for this provider identity
    And the provider email does not match an existing Wyatt account as verified
    When I choose to sign up with GitHub or Discord
    Then Wyatt creates an account for my provider identity

  @auth-integration @id-auth-013 @accepted @category-core @auth
  Scenario: Choose whether to create or join an organization
    Given I have signed up with GitHub or Discord
    And I do not yet belong to a Wyatt organization
    When I continue from account creation
    Then I can choose to create a new organization or join an existing one

  @auth-integration @id-auth-014 @accepted @category-core @auth
  Scenario: Become the first administrator of a new organization
    Given I have signed up with GitHub or Discord
    And I do not yet belong to a Wyatt organization
    And I have a verified contact email address
    When I continue from account creation
    And I choose to create a new organization
    Then the workspace form asks only for a name and primary operating jurisdiction
    When I create a new organization named "Harbor Works" in the primary operating jurisdiction "Ontario, Canada"
    Then Wyatt creates a workspace named "Harbor Works" with primary operating jurisdiction "Ontario, Canada"
    And Wyatt assigns the workspace a stable platform-generated host
    And I become its initial administrator
    And my session is scoped to that organization
    And the workspace overview actions have a visible gap
    When I open my workspace dashboard
    Then I see the saved jurisdiction on my workspace dashboard
    When I open workspace role setup
    Then I can manage roles for linked workforce accounts

  @auth-integration @id-auth-017 @accepted @category-core @auth
  Scenario: Verify a contact email before creating an organization
    Given I have signed up with GitHub or Discord
    And I do not yet belong to a Wyatt organization
    And I do not have a verified contact email address
    When I choose to create a new organization
    Then Wyatt does not create the organization until that email is verified
    And Wyatt asks me to provide and verify a contact email address
    When I verify the contact email address
    Then I can continue creating the organization

  @id-auth-015 @accepted @category-core @auth
  Scenario: Join an existing organization with a valid invitation
    Given a pre-approved organization has invited the verified email of my provider account
    And I have signed up with GitHub or Discord
    And I do not yet belong to a Wyatt organization
    And I have a verified contact email address
    When I open the contractor invitation link
    Then Wyatt associates my account with the organization authorized by the invitation
    And Wyatt grants me access only to that organization
    And my session is scoped to the invited organization

  @id-auth-020 @mvp @accepted @category-core @auth
  Scenario: Enter contractor onboarding when my verified provider email matches the invitation
    Given a pre-approved organization has invited the verified email of my provider account
    When I open the contractor invitation link
    Then I am asked to authenticate with a configured provider
    When I authenticate with that provider
    Then Wyatt authenticates or links my account according to the account-linking rules
    And Wyatt associates my account with the organization authorized by the invitation
    And Wyatt grants me access only to that organization
    And Wyatt takes me to the contractor onboarding entry point for that organization
    And Wyatt does not ask me to create or choose another organization

  @id-auth-023 @mvp @accepted @category-core @auth
  Scenario: Verify the invited email when my provider supplies no verified email
    Given a pre-approved organization has invited a specific contractor email
    And I authenticate with a provider that supplies no verified email
    When I continue from the contractor invitation
    Then Wyatt asks me to provide and verify the invitation email as my contact email
    And Wyatt does not associate my account with the organization until that email is verified
    When I verify the invitation email as my contact email
    Then Wyatt associates my account with the organization authorized by the invitation
    And Wyatt grants me access only to that organization
    And Wyatt takes me to the contractor onboarding entry point for that organization

  @id-auth-021 @mvp @accepted @category-core @auth
  Scenario: Keep organization access blocked when my verified email does not match the contractor invitation
    Given I have a valid contractor onboarding invitation addressed to one email
    And I authenticate with a Wyatt account whose verified contact email is different
    When I try to redeem the invitation
    Then Wyatt does not associate my account with the invited organization
    And Wyatt does not grant me access to the organization's contractor onboarding
    And Wyatt explains that the verified contact email must match the invitation address
    And I can retry after verifying the invitation address as my contact email

  @id-auth-018 @mvp @accepted @category-core @auth
  Scenario: Verify a contact email before joining an organization
    Given a pre-approved organization has invited a specific contractor email
    And I have signed up with GitHub or Discord
    And I do not yet belong to a Wyatt organization
    And I do not have a verified contact email address
    When I try to join an existing organization
    Then Wyatt asks me to provide and verify a contact email address
    And Wyatt does not associate my account with the organization until that email is verified
    When I verify the contact email address
    Then I can continue with the invitation process
    When I open the contractor invitation link
    Then Wyatt associates my account with the organization authorized by the invitation
    And my session is scoped to the invited organization

  # Superseded by accepted AUTH-014 under DEC-0010; general workspace creation does not collect type-specific details.
  @id-auth-019 @superseded @category-core @auth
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
  @auth-integration @id-auth-022 @accepted @category-core @auth @dev-only
  Scenario: Sign in with Wyatt's local test account during development
    Given I have no active Wyatt session
    And development OAuth is enabled for this Wyatt deployment
    And I open the home page
    When I follow the "Sign in" account entry action
    Then I see an option to use the local development test account
    When I choose the local development test account
    Then I am signed in as Wyatt's local development test account
    When I sign out from connected accounts
    Then the public home is visible and my session is cleared

  @auth-integration @id-auth-025 @accepted @category-core @auth @dev-only
  Scenario: Sign in as the small-business account during development
    Given I am signed out using local development authentication
    And development OAuth is enabled for this Wyatt deployment
    And I open the home page
    When I follow the "Sign in" account entry action
    Then I see an option to use the small-business administrator test account
    When I choose the small-business administrator test account
    Then I am signed in as the small-business administrator test account

  @auth-integration @id-auth-026 @accepted @category-core @auth @dev-only
  Scenario: Sign in as the contractor account during development
    Given I am signed out using local development authentication
    And development OAuth is enabled for this Wyatt deployment
    And I open the home page
    When I follow the "Sign in" account entry action
    Then I see an option to use the contractor test account
    When I choose the contractor test account
    Then I am signed in as the contractor test account

  @id-auth-027 @accepted @category-core @auth @dev-only
  Scenario: Reject local OAuth requests when development authentication is disabled
    When I submit forged requests to the local OAuth endpoints
    Then each local OAuth endpoint responds with not found
