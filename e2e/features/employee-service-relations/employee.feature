@lifecycle_active_work @worker_employee @platform_workforce
Feature: Ask for workplace service; raise a workplace concern

  Rule: Employees can submit workplace requests or concerns through available reporting channels.

    # Source: APQC Cross-Industry PCF, Version 8.0, provides a customizable process taxonomy; request-to-resolution behavior here is a generic workflow proposal. https://www.apqc.org/resource-library/resource-listing/apqc-process-classification-framework-pcf-cross-industry-pdf-13
    @actor_worker @process_employee_relations @operation_create @jurisdiction_unknown @evidence_domain_reference @coverage_suggested
    @important
    Scenario: Ask a routine workplace policy question
      Given an employee needs clarification about a workplace policy
      When the employee sends a question through an available service contact
      Then the request is available for triage
      And the employee can see where to expect a response


    # Source: EEOC, harassment policy tips (https://www.eeoc.gov/employers/small-business/harassment-policy-tips), recommends multiple accessible reporting options plus a channel outside the accused person's chain of command. U.S. federal guidance; organizational workflow proposal.
    @actor_worker @process_employee_relations @operation_create @jurisdiction_us @evidence_government_guidance @coverage_partial
    Scenario: Raise a concern outside the manager's chain
      Given an employee has a concern about their manager
      When the employee sends the concern to a designated people-operations contact
      Then the concern is received without requiring the manager to accept it
      And the employee can see that the concern was received

    # Source: Acas, raising a formal grievance (https://www.acas.org.uk/grievance-procedure-step-by-step/step-2-raising-a-grievance), describes the usual written complaint contents; it advises checking local policy. Great Britain guidance; workflow candidate.
    @actor_worker @process_employee_relations @operation_create @jurisdiction_gb @evidence_domain_reference @coverage_partial
    Scenario: Submit a grievance with the information available
      Given an employee wants to make a formal grievance
      When the employee sends a description of the issue with any available evidence
      Then the grievance is available for assessment
      And missing evidence does not silently change the grievance into a resolved case

    # Source: Acas, grievance meeting (https://www.acas.org.uk/grievance-procedure-step-by-step/step-4-the-grievance-meeting), describes an opportunity to explain the grievance while presenting evidence. Great Britain guidance; exact process depends on policy, with legal applicability varying.
    @actor_worker @process_employee_relations @operation_review @jurisdiction_gb @evidence_domain_reference @coverage_partial
    Scenario: Add evidence after raising a concern
      Given an employee has an open concern, then later finds a relevant message
      When the employee provides the message to the case contact
      Then the message is added to the case material for consideration
      And the employee can identify that additional material was received

    # Source: EEOC, harassment policy tips (https://www.eeoc.gov/employers/small-business/harassment-policy-tips), says employees should report suspected retaliation through reporting channels. U.S. federal guidance; duty, protections depend on facts, law.
    @actor_worker @process_employee_relations @operation_create @jurisdiction_us @evidence_government_guidance @coverage_partial
    Scenario: Report possible retaliation after raising a concern
      Given an employee has raised a workplace concern
      When the employee reports a new adverse treatment as possible retaliation
      Then the new report is available for prompt assessment
      And it is not hidden from authorized case handlers because the original matter is pending

    # Source: Acas, grievance procedure (https://www.acas.org.uk/grievance-procedure-step-by-step/step-4-the-grievance-meeting), says a worker may have a statutory right to bring an appropriate companion to a grievance meeting in Great Britain, subject to legal requirements.
    @actor_worker @process_employee_relations @operation_review @jurisdiction_gb @evidence_domain_reference @coverage_partial
    Scenario: Ask to bring a companion to a grievance meeting
      Given an employee has been invited to a grievance meeting in Great Britain
      When the employee asks to bring a workplace companion
      Then the request is recorded for consideration under the applicable right, subject to policy
      And the employee receives a clear response before the meeting

    # Source: EEOC, harassment policy tips (https://www.eeoc.gov/employers/small-business/harassment-policy-tips), recommends reporting options accessible to employees. U.S. federal guidance; accommodation of channel format is an organizational proposal, legal details vary.
    @actor_worker @process_employee_relations @operation_create @jurisdiction_us @evidence_government_guidance @coverage_suggested
    Scenario: Request an accessible way to report
      Given an employee cannot use the standard reporting format
      When the employee asks for another accessible reporting option
      Then the employee is shown an available alternative contact method
      And the concern can be submitted without requiring the inaccessible format
