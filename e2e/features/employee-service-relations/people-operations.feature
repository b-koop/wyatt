@lifecycle_active_work @worker_employee @platform_workforce
Feature: Assess; resolve workplace relations cases

  Rule: Case information is shared only with people who need it for an authorized case role.

    # Source: APQC Cross-Industry PCF, Version 8.0, provides a customizable process taxonomy; triage plus response behavior here is a generic workflow proposal.
    @actor_people_ops @process_employee_relations @operation_complete @jurisdiction_unknown @evidence_domain_reference @coverage_suggested
    @important
    Scenario: Resolve a routine workplace policy question
      Given an authorized handler has received a routine policy question
      When the handler sends an answer or routes the question to an appropriate contact
      Then the employee receives the answer or the next contact point
      And the request is marked complete only when the response or handoff is recorded

    # Source: EEOC harassment policy tips (https://www.eeoc.gov/employers/small-business/harassment-policy-tips), recommends confidentiality to the greatest extent possible while conducting a fair investigation. U.S. federal guidance; workflow detail is a generic proposal.
    @actor_people_ops @process_employee_relations @operation_create @jurisdiction_us @evidence_government_guidance @coverage_partial
    Scenario: Acknowledge a received concern
      Given a concern has reached an authorized case handler
      When the case handler records receipt
      Then the employee receives an acknowledgement; the next contact point is provided
      And unrelated staff cannot view the sensitive case details

    # Source: Acas, carrying out an investigation (https://www.acas.org.uk/investigations-for-discipline-and-grievance-step-by-step/step-3-carrying-out-an-investigation), recommends an objective investigation while avoiding an investigator involved in the underlying matter. Great Britain guidance; legal applicability varies.
    @actor_people_ops @process_employee_relations @operation_assign @jurisdiction_gb @evidence_domain_reference @coverage_partial
    Scenario: Reassign a case after a conflict is disclosed
      Given an assigned handler identifies a personal or reporting-line conflict
      When the handler discloses the conflict
      Then the case is referred for assignment to an impartial handler
      And the conflicted handler does not decide the case

    # Source: EEOC guidance for small employers on harassment by supervisors (https://www.eeoc.gov/laws/guidance/questions-answers-small-employers-employer-liability-harassment-supervisors), describes interviews of relevant people, plus review of relevant documents. U.S. federal guidance; not a universal required sequence.
    @actor_people_ops @process_employee_relations @operation_review @jurisdiction_us @evidence_government_guidance @coverage_partial
    Scenario: Continue assessment when evidence is incomplete
      Given a case handler has received a concern but key evidence is unavailable
      When the handler records the information gathered, including the remaining gaps
      Then the case remains under assessment or is marked with an explained outcome
      And the employee is told what information is still needed where appropriate

    # Source: EEOC harassment policy tips (https://www.eeoc.gov/employers/small-business/harassment-policy-tips), recommends prompt review, thorough impartial investigation, plus protection against retaliation. U.S. federal guidance; urgency criteria, response times need organizational policy.
    @actor_people_ops @process_employee_relations @operation_assign @jurisdiction_us @evidence_government_guidance @coverage_partial
    Scenario: Escalate a concern that indicates immediate risk
      Given a report describes a credible immediate threat to a person's safety
      When the receiving handler identifies the urgent risk
      Then the handler routes the matter promptly to an authorized urgent-response contact
      And access to case details remains limited to people needed for the response

    # Source: EEOC harassment policy tips (https://www.eeoc.gov/employers/small-business/harassment-policy-tips), recommends confidentiality only to the greatest extent possible, alongside effective response. U.S. federal guidance; no universal acknowledgement timetable is specified.
    @actor_people_ops @process_employee_relations @operation_notify @jurisdiction_us @evidence_government_guidance @coverage_partial
    Scenario: Explain a delay in a complex investigation
      Given an investigation cannot meet its expected update date
      When the case handler updates the employee
      Then the employee receives the reason for delay; a revised expected update follows
      And the case remains visibly unresolved until a decision or other explained closure

    # Source: Acas outcome guidance (https://www.acas.org.uk/grievance-procedure-step-by-step/step-5-deciding-the-outcome), recommends communicating an outcome in writing, with an appeal option. Great Britain guidance; exact rights depend on the worker, circumstances.
    @actor_people_ops @process_employee_relations @operation_complete @jurisdiction_gb @evidence_domain_reference @coverage_partial
    Scenario: Communicate a grievance outcome without exposing another person's private sanction
      Given a grievance investigation has reached an outcome
      When the case handler sends the decision to the employee who raised it
      Then the employee receives the decision, including any applicable review or appeal route
      And confidential disciplinary details about another person are not disclosed unnecessarily

    # Source: Acas, appealing a disciplinary or grievance outcome (https://www.acas.org.uk/appealing-a-disciplinary-or-grievance-outcome/how-to-appeal), recommends an appeal handled by someone sufficiently impartial who was not previously involved. Great Britain guidance; legal applicability varies.
    @actor_people_ops @process_employee_relations @operation_assign @jurisdiction_gb @evidence_domain_reference @coverage_partial
    Scenario: Assign an appeal to an uninvolved decision maker
      Given an employee appeals a grievance outcome
      When the case handler assigns an appeal reviewer
      Then the reviewer has not previously decided the grievance
      And the appeal can consider the stated grounds, including any relevant new evidence

    # Source: U.S. EEOC's summary of 29 CFR Part 1602, §1602.14 (https://www.eeoc.gov/employers/summary-selected-recordkeeping-obligations-29-cfr-part-1602), requires covered employers to retain relevant records through final disposition after a charge is filed. U.S. federal Title VII scope only.
    @actor_people_ops @process_employee_relations @operation_track @jurisdiction_us @evidence_regulation @coverage_partial
    Scenario: Preserve records after a relevant charge is filed
      Given a workplace case record is relevant to a filed Title VII charge
      When the employer identifies the charge, including its relevance to the record
      Then relevant records are preserved through final disposition of the charge or related lawsuit
      And routine deletion does not remove those records during the preservation period

    # Source: Acas, grievance meeting (https://www.acas.org.uk/grievance-procedure-step-by-step/step-4-the-grievance-meeting), says confidentiality obligations plus data-protection obligations matter during investigations. Great Britain guidance; the precise access model is a generic design proposal.
    @actor_people_ops @process_employee_relations @operation_review @jurisdiction_gb @evidence_domain_reference @coverage_suggested
    Scenario: Deny an unauthorized request to view case evidence
      Given a staff member has no authorized role in a confidential case
      When the staff member requests the evidence file
      Then access is denied
      And the denial does not reveal the evidence or identities of people involved
