@lifecycle_onboarding @worker_contractor
Feature: Contractor onboarding
  Describe engagement setup without treating a contract label as a legal classification.
  # Classification context: https://www.irs.gov/businesses/small-businesses-self-employed/independent-contractor-self-employed-or-employee
  # Occupational classification is distinct from employment status: https://isco.ilo.org/en/isco-08/

  Rule: Contractor onboarding steps depend on the agreed engagement or applicable jurisdiction.

    @id-onboarding-001 @mvp @accepted @category-core @worker_contractor @jurisdiction_us
    Scenario: Confirm the contracting business before contractor onboarding proceeds
      Given a U.S. business has created a Wyatt workspace
      And the organization is pre-approved to sign up U.S. contractors
      When an authorized organization administrator prepares contractor onboarding
      Then Wyatt asks the administrator to confirm the contracting business's legal name and address
      And Wyatt lets the administrator use the workspace name as the legal name when it is correct
      And Wyatt does not require an EIN, formation documents, or payment details unless an enabled service requires them
      And Wyatt explains why any additional sensitive information is needed

    @id-onboarding-005 @accepted @category-core @actor_people_ops @process_access @operation_update
    Scenario: Configure contractor invitation expiry for an organization
      Given a Wyatt organization has no contractor invitation expiry configured
      And an authorized organization administrator manages its invitation policy
      When the administrator configures invitation links to expire after 30 calendar days
      Then Wyatt stores a 30-calendar-day expiry for contractor invitations


    @id-onboarding-006 @accepted @category-core @actor_people_ops @process_access @operation_update
    Scenario: Record the confirmed contracting business identity
      # Records administrator-supplied values only; this does not verify legal formation or the address externally.
      Given a Wyatt organization has no contracting business identity on record
      And an authorized organization administrator is available to confirm business details
      When the administrator confirms the legal business name "Pine & Alder Studio" and address "17 Example Way, Denver, CO 80202"
      Then Wyatt records that name and address as the organization's contracting business identity

    @id-onboarding-003 @mvp @accepted @category-core @actor_people_ops @actor_contractor @process_access @operation_invite @jurisdiction_us
    Scenario: Issue an expiring invitation to a named contractor
      Given an organization is pre-approved to sign up U.S. contractors
      And its contracting business identity is recorded by its initial administrator
      And its contractor invitation expiry is configured to 30 calendar days
      When an authorized administrator invites "Riley Morgan" at "riley.morgan@example.test"
      Then Wyatt emails the contractor a link for "Pine & Alder Studio" that expires 30 calendar days after issue
      And Wyatt records the contractor's invitation as pending

    @id-onboarding-007 @mvp @accepted @category-core @actor_people_ops @operation_invite
    Scenario: Reject a second pending invitation for the same contractor email
      Given an organization is pre-approved to sign up U.S. contractors
      And its contracting business identity is recorded by its initial administrator
      And its contractor invitation expiry is configured to 30 calendar days
      And a pending contractor invitation exists for "Riley Morgan" at "riley.morgan@example.test"
      When an authorized administrator invites "Riley Morgan" at "RILEY.MORGAN@example.test"
      Then Wyatt rejects the duplicate pending invitation
      And Wyatt leaves the original invitation pending
      And Wyatt does not queue a second invitation email

    @id-onboarding-008 @mvp @accepted @category-core @actor_people_ops @operation_invite
    Scenario: Resend a pending contractor invitation with a new one-time link
      Given an organization is pre-approved to sign up U.S. contractors
      And its contracting business identity is recorded by its initial administrator
      And its contractor invitation expiry is configured to 30 calendar days
      And a pending contractor invitation exists for "Riley Morgan" at "riley.morgan@example.test"
      When an authorized administrator resends the pending invitation
      Then Wyatt sends a new invitation link for the existing pending invitation
      And Wyatt invalidates the previously sent invitation link
      And Wyatt preserves the pending invitation's original expiry

    @draft @gap-identified
    Scenario Outline: Opening an unavailable link has no effect on the invitation
      Given a contractor invitation was pending when its link was issued
      And <condition>
      When the contractor opens that link
      Then Wyatt says the link is unavailable and directs the contractor to contact the original inviter
      And the response reveals no contractor, inviter, organization, or invitation details
      And no onboarding starts and no account or access is created
      And opening that link does not change the invitation or consume any newer link

      Examples:
        | condition                                                             |
        | the link is current and the invitation expiry has just arrived        |
        | the link is current and the invitation expiry has passed              |
        | a resend replaced the link and the original expiry has not arrived    |

    @draft @gap-identified
    Scenario: The replacement link is usable before the original deadline
      Given an authorized administrator resent a pending contractor invitation
      And its replacement link is unused and the original expiry has not arrived
      When the intended contractor opens the replacement link
      Then Wyatt allows the contractor to proceed to the invitation acceptance step

    @id-onboarding-002 @mvp @draft @needs-human-validation @category-core @actor_contractor @process_workforce_record @operation_create @condition_country_specific @jurisdiction_us @coverage_unknown
    Scenario: Start U.S. contractor onboarding with configured service tasks
      Given U.S. contractor sign-up preapproval is in place
      And the contracting business identity has been confirmed
      And no additional sensitive information is configured for onboarding preparation
      And the contractor can access the onboarding entry point
      And the engagement's work state and start date are recorded
      And the service configuration includes the task "Share project access preferences" for the "Organization administrator" to "Coordinate project access before work begins" with initial status "not_started"
      When the contractor starts onboarding
      Then Wyatt creates a pending contractor onboarding record
      And Wyatt displays only the service-configured onboarding tasks with each task's purpose, responsible owner, and initial status
      And Wyatt explains why each sensitive field or document is requested
      And the organization retains responsibility for the worker-classification decision


    @actor_people_ops @process_agreement @operation_create @coverage_suggested
    Scenario: Prepare an agreement for a contractor engagement
      # Process source: human-capital process categories are broad; this is not proof of a software agreement workflow. [APQC Cross-Industry PCF, Version 8.0](https://www.apqc.org/resource-library/resource-listing/apqc-process-classification-framework-pcf-cross-industry-pdf-13); [IRS worker classification](https://www.irs.gov/businesses/small-businesses-self-employed/independent-contractor-self-employed-or-employee)
      Given the organization has agreed the engagement scope; commercial terms are set
      When an authorized administrator prepares the agreement
      Then the contractor can review the proposed terms before accepting them
      # Research: identify agreement templates, approval authority, signature order, amendment rules for each engagement model.

    @actor_contractor @process_agreement @operation_sign @outcome_pending @coverage_suggested
    Scenario: Review the agreement status
      # U.S. legal source only: electronic form alone does not invalidate a covered transaction; other legal or product details are not established. [15 U.S.C. § 7001](https://uscode.house.gov/us/usc/119-118/t15/s7001/)
      Given the required signatures remain outstanding from one or both parties
      When either party checks the agreement status
      Then the outstanding signature or next responsible party is identifiable
      # Research: verify when an agreement becomes effective; whether work may begin before completion.

    @actor_contractor @process_workforce_record @condition_country_specific @coverage_unknown @out-of-scope
    Scenario: Provide requested contractor or business details
      # Legal source: federal tax classification depends on the actual relationship, not a contract label. [IRS worker classification](https://www.irs.gov/businesses/small-businesses-self-employed/independent-contractor-self-employed-or-employee)
      # Out of scope for now: deciding worker classification, defining a universal required-field list, or automating jurisdiction-specific requirements.
      Given the engagement process requests personal or business information
      When the contractor submits the requested details
      Then the responsible administrator can identify any missing information
      # Research: confirm which information, registrations, or evidence apply by jurisdiction or business form.

    @actor_contractor @process_documents @condition_country_specific @coverage_unknown
    Scenario: Submit requested engagement evidence
      # Research basis: required engagement evidence depends on facts, jurisdiction; the source does not define a universal document list. [IRS worker classification](https://www.irs.gov/businesses/small-businesses-self-employed/independent-contractor-self-employed-or-employee)
      Given the organization requests evidence for the engagement
      When the contractor submits the requested documents
      Then the reviewer can identify whether the evidence is complete or needs correction
      # Research: distinguish legal, tax, identity, customer requirements; verify rejection or resubmission handling.

    @actor_contractor @process_payroll @operation_update @outcome_blocked @coverage_unknown
    Scenario: Resolve missing commercial terms before work submission
      # Research basis: compensation or approval terms depend on agreement or policy; no universal system block is asserted. [APQC Cross-Industry PCF, Version 8.0](https://www.apqc.org/resource-library/resource-listing/apqc-process-classification-framework-pcf-cross-industry-pdf-13)
      Given the agreed payment terms do not define a rate or payment basis
      When the contractor attempts to submit work for payment
      Then the parties can identify which terms need agreement before payment processing
      # Research: determine whether the engagement permits work before rates are finalized; document its approval or amendment path.

    @actor_contractor @process_workforce_record @operation_update @condition_effective_date @coverage_suggested
    Scenario: Report a changed engagement start date
      # Process context: engagement details or onboarding handoffs may need updates; no universal amendment or notice rule is established. [APQC Cross-Industry PCF](https://www.apqc.org/resource-library/resource-listing/apqc-process-classification-framework-pcf-cross-industry-pdf-13)
      Given the contractor or organization has agreed to change the engagement start date
      When the contractor reports the agreed date change
      Then the contractor can identify whether updated instructions or an agreement amendment remain outstanding

    @actor_contractor @process_access @operation_receive @coverage_suggested
    Scenario: Confirm access or equipment needed for the engagement
      # Process source: process frameworks support work preparation as an organizational activity, not a universal contractor entitlement or software workflow. [APQC Cross-Industry PCF](https://www.apqc.org/resource-library/resource-listing/apqc-process-classification-framework-pcf-cross-industry-pdf-13)
      Given the agreed scope requires organization access or equipment
      When the contractor reviews the engagement start instructions
      Then the contractor can identify the approved access or equipment arrangements or report what is missing

    @actor_contractor @process_workforce_record @operation_create @condition_country_specific @coverage_unknown
    Scenario: Ask why requested personal or business data is needed
      # United Kingdom privacy source: organizations should explain employment-record collection purposes; keep only necessary records. Applicability varies by jurisdiction or role. [ICO employment-record collection, retention](https://ico.org.uk/for-organisations/uk-gdpr-guidance-and-resources/employment/employment-practices-and-data-protection-keeping-employment-records/collecting-and-keeping-employment-records/)
      Given the contractor is asked for personal or business information for the engagement
      When the contractor asks the organization to explain the purpose of that collection
      Then the contractor can identify the responsible contact or stated purpose, or see that the question remains unresolved

    @actor_contractor @process_documents @operation_update @outcome_rejected @coverage_suggested
    Scenario: Correct engagement evidence after reviewer feedback
      # Process source: evidence review or correction are generic handoff proposals; no universal evidence list or acceptance rule is established. [APQC Cross-Industry PCF](https://www.apqc.org/resource-library/resource-listing/apqc-process-classification-framework-pcf-cross-industry-pdf-13)
      Given the reviewer has returned submitted engagement evidence with a correction request
      When the contractor provides corrected evidence
      Then the contractor can identify whether the reviewer has received it or another action remains



    @actor_people_ops @process_access @operation_terminate @coverage_suggested
    Scenario: Review contractor access at engagement end
      # Research basis: access review at exit is a generic organizational control, not a confirmed system feature. [APQC Cross-Industry PCF, Version 8.0](https://www.apqc.org/resource-library/resource-listing/apqc-process-classification-framework-pcf-cross-industry-pdf-13)
      Given a contractor's engagement has ended
      When the responsible administrator reviews the contractor's organization access
      Then the administrator can identify access that requires removal or retention
      # Research: verify access ownership, timing, exceptions, records-retention needs for the organization.
