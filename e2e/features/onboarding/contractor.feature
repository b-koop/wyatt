@lifecycle_onboarding @worker_contractor
Feature: Contractor onboarding
  Describe engagement setup without treating a contract label as a legal classification.
  # Classification context: https://www.irs.gov/businesses/small-businesses-self-employed/independent-contractor-self-employed-or-employee
  # Occupational classification is distinct from employment status: https://isco.ilo.org/en/isco-08/

  Rule: Contractor onboarding steps depend on the agreed engagement or applicable jurisdiction.

    @actor_contractor @process_workforce_record @operation_create @condition_country_specific @jurisdiction_us @coverage_unknown
    Scenario: Start United States contractor onboarding
      # Flow stub only. This does not decide classification or establish a universal required-field list.
      Given an organization has approved a contractor engagement in the United States
      And the engagement's work state and start date are recorded
      When the contractor starts onboarding
      Then Wyatt creates a pending contractor onboarding record
      And Wyatt shows the applicable engagement, tax, and reporting tasks with their owner and status
      And Wyatt explains why each sensitive field or document is requested
      And the organization retains responsibility for the worker-classification decision
      # Research: request Form W-9 only when needed for payer information reporting; determine state-specific fields and deadlines before automating.
      # Sources: https://www.irs.gov/forms-pubs/about-form-w-9 ; https://www.irs.gov/businesses/small-businesses-self-employed/employee-common-law-employee ; https://ocsp.acf.hhs.gov/irg/irgpdf.pdf?addrClassType=EMP&addrType=NHR&geoType=OGP&groupCode=EMP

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

    @actor_contractor @process_workforce_record @condition_country_specific @coverage_unknown
    Scenario: Provide requested contractor or business details
      # Legal source: federal tax classification depends on the actual relationship, not a contract label. [IRS worker classification](https://www.irs.gov/businesses/small-businesses-self-employed/independent-contractor-self-employed-or-employee)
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
