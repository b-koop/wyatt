@lifecycle_active_work @worker_employee @platform_workforce
Feature: Respond to a workplace concern as a manager

  Rule: A manager who receives a concern routes it to an appropriate contact, without promising secrecy that cannot be maintained.

    # Source: EEOC guidance for small employers on harassment by supervisors (https://www.eeoc.gov/laws/guidance/questions-answers-small-employers-employer-liability-harassment-supervisors), recommends a reporting avenue outside the employee's chain of command, with prompt, impartial investigation. U.S. federal guidance; local policy or law may add duties.
    @actor_manager @process_employee_relations @operation_create @jurisdiction_us @evidence_government_guidance @coverage_partial
    @important
    Scenario: Route a concern about another manager
      Given an employee tells a manager about a workplace concern involving a different manager
      When the receiving manager sends the concern to an authorized contact outside the implicated reporting line
      Then the employee receives the contact point for follow-up
      And the receiving manager does not conduct or decide the case if conflicted

    # Source: EEOC harassment policy tips (https://www.eeoc.gov/employers/small-business/harassment-policy-tips), recommends prompt response plus protection against retaliation. U.S. federal guidance; it does not define a universal incident threshold or response time.
    @actor_manager @process_employee_relations @operation_assign @jurisdiction_us @evidence_government_guidance @coverage_partial
    Scenario: Escalate an urgent safety concern
      Given an employee reports a credible immediate threat at work
      When the manager recognizes the immediate risk
      Then the manager promptly contacts the designated urgent-response channel
      And the manager shares only the information needed to address the risk

    # Source: EEOC harassment policy tips (https://www.eeoc.gov/employers/small-business/harassment-policy-tips), recommends confidentiality to the greatest extent possible, not an absolute promise. U.S. federal guidance.
    @actor_manager @process_employee_relations @operation_notify @jurisdiction_us @evidence_government_guidance @coverage_partial
    Scenario: Set a realistic expectation about confidentiality
      Given an employee reports sensitive conduct to a manager
      When the manager explains how the report will be handled
      Then the employee is told that information will be limited to people who need it where possible
      And the manager does not promise absolute secrecy
