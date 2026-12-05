import { err, ok, type ExecutionContext, type Result } from '@wyatt/kernel';

export type DesignateEmployeeConcernContactInput = {
  readonly contactPrincipalId: string;
  readonly contactName: string;
};

export type SubmitEmployeeManagerConcernInput = {
  readonly contactPrincipalId: string;
  readonly concernText: string;
};

export type DiscloseEmployeeConcernConflictInput = {
  readonly concernId: string;
  readonly kind: 'personal' | 'reporting_line';
};

export type ReassignEmployeeConcernInput = {
  readonly concernId: string;
  readonly contactPrincipalId: string;
};

export type EmployeeConcernConflictReferral = DiscloseEmployeeConcernConflictInput & {
  readonly disclosedAt: Date;
  readonly handlerPrincipalId: string;
};

export type EmployeeConcernConfidentialityNotice = {
  readonly message: string;
  readonly sentAt: Date;
};

const confidentialityNotice = 'We will limit sharing to people who need the information wherever possible. ' +
  'We may need to share information to review the report, respond to it, or meet legal obligations. ' +
  'We cannot promise absolute confidentiality.';

export type RouteEmployeeManagerConcernInput = SubmitEmployeeManagerConcernInput & {
  readonly employeePrincipalId: string;
  readonly implicatedManagerId: string;
};

export type RecordEmployeeConcernAssessmentInput = {
  readonly concernId: string;
  readonly informationGathered: string;
  readonly remainingGaps: string;
  readonly employeeInformationRequest?: string;
};

export type EmployeeConcernAssessment = {
  readonly status: 'under_assessment';
  readonly informationGathered: string;
  readonly remainingGaps: string;
};

export type PublishEmployeeConcernInvestigationUpdateInput = {
  readonly concernId: string;
  readonly expectedUpdateAt: Date;
} & (
  | { readonly kind: 'schedule' }
  | { readonly kind: 'delay'; readonly previousExpectedUpdateAt: Date; readonly reason: string }
);

export type EmployeeConcernInvestigationUpdate = {
  readonly status: 'unresolved';
  readonly expectedUpdateAt: Date;
  readonly delayReason?: string;
};

export type PreserveEmployeeConcernForChargeInput = {
  readonly concernId: string;
  readonly chargeReference: string;
  readonly relevance: string;
  readonly lawsuitReference?: string;
};

export type RecordEmployeeConcernChargeDispositionInput = {
  readonly concernId: string;
  readonly chargeReference: string;
  readonly proceeding: 'charge' | 'lawsuit';
  readonly dispositionReference: string;
};

export type EmployeeManagerConcernReceipt = {
  readonly concernId: string;
  readonly contactName: string;
  readonly contactPrincipalId: string;
  readonly receivedAt: Date;
  readonly intakeStatus: 'received';
  readonly acknowledgedAt?: Date;
  readonly investigationUpdate?: EmployeeConcernInvestigationUpdate;
  readonly employeeInformationRequest?: string;
};

export type AddEmployeeManagerConcernEvidenceInput = {
  readonly concernId: string;
  readonly message: string;
};

export type EmployeeManagerConcernEvidenceReceipt = {
  readonly concernId: string;
  readonly evidenceId: string;
  readonly receivedAt: Date;
};

export type ReportPossibleRetaliationInput = {
  readonly concernId: string;
  readonly description: string;
};

export type EmployeeRetaliationReport = {
  readonly reportId: string;
  readonly concernId: string;
  readonly description: string;
  readonly receivedAt: Date;
  readonly assessmentStatus: 'awaiting_assessment';
};

export type EmployeeManagerConcernEvidence = { readonly evidenceId: string; readonly message: string };

export type EmployeeManagerConcernForTriage = EmployeeManagerConcernReceipt & {
  readonly concernText: string;
  readonly evidence: readonly EmployeeManagerConcernEvidence[];
  readonly assessment?: EmployeeConcernAssessment;
};

type RecordedReceipt = Omit<EmployeeManagerConcernReceipt, 'intakeStatus'>;

export interface EmployeeManagerConcernRepository {
  designate(context: ExecutionContext, input: DesignateEmployeeConcernContactInput): Promise<boolean>;
  submit(context: ExecutionContext, input: SubmitEmployeeManagerConcernInput & { employeeProfileId: string; managerId: string }): Promise<string | undefined>;
  reportPossibleRetaliation(context: ExecutionContext, input: ReportPossibleRetaliationInput): Promise<string | undefined>;
  findRetaliationReports(context: ExecutionContext, concernId: string): Promise<readonly Omit<EmployeeRetaliationReport, 'assessmentStatus'>[] | undefined>;
  discloseConflict(context: ExecutionContext, input: DiscloseEmployeeConcernConflictInput): Promise<boolean>;
  listConflictReferrals(context: ExecutionContext): Promise<readonly EmployeeConcernConflictReferral[]>;
  reassign(context: ExecutionContext, input: ReassignEmployeeConcernInput): Promise<boolean>;
  preserveForCharge(context: ExecutionContext, input: PreserveEmployeeConcernForChargeInput): Promise<boolean>;
  recordChargeDisposition(context: ExecutionContext, input: RecordEmployeeConcernChargeDispositionInput): Promise<boolean>;
  publishInvestigationUpdate(context: ExecutionContext, input: PublishEmployeeConcernInvestigationUpdateInput): Promise<boolean>;
  recordAssessment(context: ExecutionContext, input: RecordEmployeeConcernAssessmentInput): Promise<boolean>;
  acknowledge(context: ExecutionContext, concernId: string): Promise<boolean>;
  sendConfidentialityNotice(context: ExecutionContext, concernId: string, message: string): Promise<boolean>;
  findOwnConfidentialityNotice(context: ExecutionContext, concernId: string): Promise<EmployeeConcernConfidentialityNotice | undefined>;
  route(context: ExecutionContext, input: RouteEmployeeManagerConcernInput): Promise<string | undefined>;
  addEvidence(context: ExecutionContext, input: AddEmployeeManagerConcernEvidenceInput): Promise<EmployeeManagerConcernEvidenceReceipt | undefined>;
  findOwn(context: ExecutionContext, concernId: string): Promise<RecordedReceipt | undefined>;
  findEvidenceForTriage(context: ExecutionContext, concernId: string, evidenceId: string): Promise<EmployeeManagerConcernEvidence | undefined>;
  findForTriage(context: ExecutionContext, concernId: string): Promise<Omit<EmployeeManagerConcernForTriage, 'intakeStatus'> | undefined>;
}

const UUID = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

function readText(value: unknown, maxLength: number): string | undefined {
  if (typeof value !== 'string' || value.length > maxLength || value.includes('\0')) return undefined;
  return value.trim() || undefined;
}

function readConcernId(input: unknown): string | undefined {
  const id = input && typeof input === 'object' && 'concernId' in input ? input.concernId : undefined;
  return typeof id === 'string' && UUID.test(id) ? id : undefined;
}

export async function designateEmployeeConcernContact(
  context: ExecutionContext,
  input: unknown,
  repository: EmployeeManagerConcernRepository,
): Promise<Result<true>> {
  if (context.principal.kind !== 'user' || !context.principal.permissions.includes('workforce.employee_concern_contact.designate')) {
    return err({ code: 'forbidden' });
  }
  if (!input || typeof input !== 'object') return err({ code: 'invalid_input' });
  const { contactPrincipalId, contactName: value } = input as Record<string, unknown>;
  const contactName = readText(value, 200);
  if (typeof contactPrincipalId !== 'string' || !UUID.test(contactPrincipalId) || !contactName) return err({ code: 'invalid_input' });
  return await repository.designate(context, { contactPrincipalId: contactPrincipalId.toLowerCase(), contactName })
    ? ok(true) : err({ code: 'conflict' });
}

export async function submitEmployeeManagerConcern(
  context: ExecutionContext,
  input: unknown,
  repository: EmployeeManagerConcernRepository,
  findEmployee: () => Promise<{ id: string; managerId: string } | undefined>,
): Promise<Result<string>> {
  if (context.principal.kind !== 'user') return err({ code: 'forbidden' });
  if (!input || typeof input !== 'object') return err({ code: 'invalid_input' });
  const { contactPrincipalId, concernText: value } = input as Record<string, unknown>;
  const concernText = readText(value, 4000);
  if (typeof contactPrincipalId !== 'string' || !UUID.test(contactPrincipalId) || !concernText) return err({ code: 'invalid_input' });

  const employee = await findEmployee();
  if (!employee) return err({ code: 'not_found' });
  const contact = contactPrincipalId.toLowerCase();
  if (employee.managerId.toLowerCase() === contact || context.principal.id.toLowerCase() === contact) return err({ code: 'conflict' });
  const id = await repository.submit(context, {
    contactPrincipalId: contact, concernText, employeeProfileId: employee.id, managerId: employee.managerId,
  });
  return id ? ok(id) : err({ code: 'not_found' });
}

export async function getOwnEmployeeManagerConcern(
  context: ExecutionContext,
  input: unknown,
  repository: EmployeeManagerConcernRepository,
): Promise<Result<EmployeeManagerConcernReceipt>> {
  if (context.principal.kind !== 'user') return err({ code: 'forbidden' });
  const id = readConcernId(input);
  if (!id) return err({ code: 'invalid_input' });
  const receipt = await repository.findOwn(context, id);
  return receipt ? ok({ ...receipt, intakeStatus: 'received' }) : err({ code: 'not_found' });
}

export async function getEmployeeManagerConcernForTriage(
  context: ExecutionContext,
  input: unknown,
  repository: EmployeeManagerConcernRepository,
): Promise<Result<EmployeeManagerConcernForTriage>> {
  if (context.principal.kind !== 'user' || !context.principal.permissions.includes('workforce.employee_manager_concern.triage')) {
    return err({ code: 'forbidden' });
  }
  const id = readConcernId(input);
  if (!id) return err({ code: 'invalid_input' });
  const concern = await repository.findForTriage(context, id);
  return concern ? ok({ ...concern, intakeStatus: 'received' }) : err({ code: 'not_found' });
}

export async function addEmployeeManagerConcernEvidence(
  context: ExecutionContext,
  input: unknown,
  repository: EmployeeManagerConcernRepository,
): Promise<Result<EmployeeManagerConcernEvidenceReceipt>> {
  if (context.principal.kind !== 'user') return err({ code: 'forbidden' });
  const concernId = readConcernId(input);
  const message = input && typeof input === 'object' && 'message' in input ? readText(input.message, 4000) : undefined;
  if (!concernId || !message) return err({ code: 'invalid_input' });
  const receipt = await repository.addEvidence(context, { concernId, message });
  return receipt ? ok(receipt) : err({ code: 'not_found' });
}

export async function reportPossibleRetaliation(
  context: ExecutionContext,
  input: unknown,
  repository: EmployeeManagerConcernRepository,
): Promise<Result<string>> {
  if (context.principal.kind !== 'user') return err({ code: 'forbidden' });
  const concernId = readConcernId(input);
  const description = input && typeof input === 'object' && 'description' in input ? readText(input.description, 4000) : undefined;
  if (!concernId || !description) return err({ code: 'invalid_input' });
  const id = await repository.reportPossibleRetaliation(context, { concernId, description });
  return id ? ok(id) : err({ code: 'not_found' });
}

export async function listRetaliationReportsForAssessment(
  context: ExecutionContext,
  input: unknown,
  repository: EmployeeManagerConcernRepository,
): Promise<Result<readonly EmployeeRetaliationReport[]>> {
  if (context.principal.kind !== 'user' || !context.principal.permissions.includes('workforce.employee_manager_concern.triage')) {
    return err({ code: 'forbidden' });
  }
  const concernId = readConcernId(input);
  if (!concernId) return err({ code: 'invalid_input' });
  const reports = await repository.findRetaliationReports(context, concernId);
  return reports ? ok(reports.map(report => ({ ...report, assessmentStatus: 'awaiting_assessment' as const })))
    : err({ code: 'not_found' });
}

export async function routeEmployeeManagerConcern(
  context: ExecutionContext,
  input: unknown,
  repository: EmployeeManagerConcernRepository,
): Promise<Result<string>> {
  if (context.principal.kind !== 'user' || !context.principal.permissions.includes('workforce.employee_manager_concern.route')) {
    return err({ code: 'forbidden' });
  }
  if (!input || typeof input !== 'object') return err({ code: 'invalid_input' });
  const { employeePrincipalId, implicatedManagerId, contactPrincipalId, concernText: rawText } = input as Record<string, unknown>;
  const concernText = readText(rawText, 4000);
  if (typeof employeePrincipalId !== 'string' || !UUID.test(employeePrincipalId) ||
    typeof implicatedManagerId !== 'string' || !UUID.test(implicatedManagerId) ||
    typeof contactPrincipalId !== 'string' || !UUID.test(contactPrincipalId) || !concernText) return err({ code: 'invalid_input' });
  const employee = employeePrincipalId.toLowerCase();
  const implicated = implicatedManagerId.toLowerCase();
  const contact = contactPrincipalId.toLowerCase();
  const receiver = context.principal.id.toLowerCase();
  if (new Set([employee, implicated, contact, receiver]).size !== 4) return err({ code: 'conflict' });
  const id = await repository.route(context, {
    employeePrincipalId: employee, implicatedManagerId: implicated, contactPrincipalId: contact, concernText,
  });
  return id ? ok(id) : err({ code: 'not_found' });
}

export async function sendEmployeeConcernConfidentialityNotice(
  context: ExecutionContext,
  input: unknown,
  repository: EmployeeManagerConcernRepository,
): Promise<Result<true>> {
  if (context.principal.kind !== 'user' || !context.principal.permissions.includes('workforce.employee_manager_concern.route')) {
    return err({ code: 'forbidden' });
  }
  const concernId = readConcernId(input);
  if (!concernId) return err({ code: 'invalid_input' });
  return await repository.sendConfidentialityNotice(context, concernId, confidentialityNotice)
    ? ok(true) : err({ code: 'not_found' });
}

export async function getOwnEmployeeConcernConfidentialityNotice(
  context: ExecutionContext,
  input: unknown,
  repository: EmployeeManagerConcernRepository,
): Promise<Result<EmployeeConcernConfidentialityNotice>> {
  if (context.principal.kind !== 'user') return err({ code: 'forbidden' });
  const concernId = readConcernId(input);
  if (!concernId) return err({ code: 'invalid_input' });
  const notice = await repository.findOwnConfidentialityNotice(context, concernId);
  return notice ? ok(notice) : err({ code: 'not_found' });
}

export async function acknowledgeEmployeeManagerConcern(
  context: ExecutionContext,
  input: unknown,
  repository: EmployeeManagerConcernRepository,
): Promise<Result<true>> {
  if (context.principal.kind !== 'user' || !context.principal.permissions.includes('workforce.employee_manager_concern.triage')) {
    return err({ code: 'forbidden' });
  }
  const id = readConcernId(input);
  if (!id) return err({ code: 'invalid_input' });
  return await repository.acknowledge(context, id) ? ok(true) : err({ code: 'not_found' });
}

export async function discloseEmployeeConcernConflict(
  context: ExecutionContext,
  input: unknown,
  repository: EmployeeManagerConcernRepository,
): Promise<Result<true>> {
  if (context.principal.kind !== 'user' || !context.principal.permissions.includes('workforce.employee_manager_concern.triage')) {
    return err({ code: 'forbidden' });
  }
  const concernId = readConcernId(input);
  const kind = input && typeof input === 'object' && 'kind' in input ? input.kind : undefined;
  if (!concernId || (kind !== 'personal' && kind !== 'reporting_line')) return err({ code: 'invalid_input' });
  return await repository.discloseConflict(context, { concernId, kind }) ? ok(true) : err({ code: 'not_found' });
}

export async function listEmployeeConcernConflictReferrals(context: ExecutionContext, repository: EmployeeManagerConcernRepository) {
  if (context.principal.kind !== 'user' || !context.principal.permissions.includes('workforce.employee_manager_concern.reassign')) {
    return err({ code: 'forbidden' });
  }
  return ok(await repository.listConflictReferrals(context));
}

export async function reassignEmployeeConcern(
  context: ExecutionContext,
  input: unknown,
  repository: EmployeeManagerConcernRepository,
): Promise<Result<true>> {
  if (context.principal.kind !== 'user' || !context.principal.permissions.includes('workforce.employee_manager_concern.reassign')) {
    return err({ code: 'forbidden' });
  }
  const concernId = readConcernId(input);
  const contact = input && typeof input === 'object' && 'contactPrincipalId' in input ? input.contactPrincipalId : undefined;
  if (!concernId || typeof contact !== 'string' || !UUID.test(contact)) return err({ code: 'invalid_input' });
  return await repository.reassign(context, { concernId, contactPrincipalId: contact.toLowerCase() })
    ? ok(true) : err({ code: 'conflict' });
}

export async function recordEmployeeConcernAssessment(
  context: ExecutionContext,
  input: unknown,
  repository: EmployeeManagerConcernRepository,
): Promise<Result<true>> {
  if (context.principal.kind !== 'user' || !context.principal.permissions.includes('workforce.employee_manager_concern.triage')) {
    return err({ code: 'forbidden' });
  }
  const concernId = readConcernId(input);
  if (!concernId || !input || typeof input !== 'object') return err({ code: 'invalid_input' });
  const { informationGathered: gathered, remainingGaps: gaps, employeeInformationRequest: request } = input as Record<string, unknown>;
  const informationGathered = readText(gathered, 4000);
  const remainingGaps = readText(gaps, 4000);
  const employeeInformationRequest = readText(request, 2000);
  if (!informationGathered || !remainingGaps || (request !== undefined && !employeeInformationRequest)) {
    return err({ code: 'invalid_input' });
  }
  return await repository.recordAssessment(context, { concernId, informationGathered, remainingGaps, employeeInformationRequest })
    ? ok(true) : err({ code: 'not_found' });
}

export async function publishEmployeeConcernInvestigationUpdate(
  context: ExecutionContext,
  input: unknown,
  repository: EmployeeManagerConcernRepository,
): Promise<Result<true>> {
  if (context.principal.kind !== 'user' || !context.principal.permissions.includes('workforce.employee_manager_concern.triage')) {
    return err({ code: 'forbidden' });
  }
  const concernId = readConcernId(input);
  if (!concernId || !input || typeof input !== 'object') return err({ code: 'invalid_input' });
  const { kind, expectedUpdateAt, previousExpectedUpdateAt, reason: wording } = input as Record<string, unknown>;
  if (!(expectedUpdateAt instanceof Date) || !Number.isFinite(expectedUpdateAt.getTime()) || expectedUpdateAt <= context.now) {
    return err({ code: 'invalid_input' });
  }
  let update: PublishEmployeeConcernInvestigationUpdateInput;
  if (kind === 'schedule') {
    update = { concernId, expectedUpdateAt, kind };
  } else if (kind === 'delay') {
    const reason = readText(wording, 2000);
    if (!(previousExpectedUpdateAt instanceof Date) || !Number.isFinite(previousExpectedUpdateAt.getTime()) ||
      expectedUpdateAt <= previousExpectedUpdateAt || !reason) return err({ code: 'invalid_input' });
    update = { concernId, expectedUpdateAt, kind, previousExpectedUpdateAt, reason };
  } else {
    return err({ code: 'invalid_input' });
  }
  return await repository.publishInvestigationUpdate(context, update) ? ok(true) : err({ code: 'conflict' });
}

export async function preserveEmployeeConcernForCharge(context: ExecutionContext, input: unknown, repository: EmployeeManagerConcernRepository): Promise<Result<true>> {
  if (context.principal.kind !== 'user' || !context.principal.permissions.includes('workforce.employee_manager_concern.hold.place')) {
    return err({ code: 'forbidden' });
  }
  const concernId = readConcernId(input);
  if (!concernId || !input || typeof input !== 'object') return err({ code: 'invalid_input' });
  const { chargeReference: charge, lawsuitReference: lawsuit, relevance: explanation } = input as Record<string, unknown>;
  const chargeReference = readText(charge, 200);
  const relevance = readText(explanation, 4000);
  const lawsuitReference = readText(lawsuit, 200);
  if (!chargeReference || !relevance || (lawsuit !== undefined && !lawsuitReference)) return err({ code: 'invalid_input' });
  return await repository.preserveForCharge(context, { concernId, chargeReference, relevance, lawsuitReference })
    ? ok(true) : err({ code: 'conflict' });
}

export async function recordEmployeeConcernChargeDisposition(
  context: ExecutionContext, input: unknown, repository: EmployeeManagerConcernRepository,
): Promise<Result<true>> {
  if (context.principal.kind !== 'user' || !context.principal.permissions.includes('workforce.employee_manager_concern.hold.dispose')) {
    return err({ code: 'forbidden' });
  }
  const concernId = readConcernId(input);
  if (!concernId || !input || typeof input !== 'object') return err({ code: 'invalid_input' });
  const { chargeReference: charge, proceeding, dispositionReference: disposition } = input as Record<string, unknown>;
  const chargeReference = readText(charge, 200);
  const dispositionReference = readText(disposition, 200);
  if (!chargeReference || !dispositionReference || (proceeding !== 'charge' && proceeding !== 'lawsuit')) return err({ code: 'invalid_input' });
  return await repository.recordChargeDisposition(context, { concernId, chargeReference, proceeding, dispositionReference })
    ? ok(true) : err({ code: 'conflict' });
}

export async function getEmployeeManagerConcernEvidence(
  context: ExecutionContext,
  input: unknown,
  repository: EmployeeManagerConcernRepository,
): Promise<Result<EmployeeManagerConcernEvidence>> {
  if (context.principal.kind !== 'user' || !context.principal.permissions.includes('workforce.employee_manager_concern.triage')) {
    return err({ code: 'not_found' });
  }
  const concernId = readConcernId(input);
  const evidenceId = input && typeof input === 'object' && 'evidenceId' in input ? input.evidenceId : undefined;
  if (!concernId || typeof evidenceId !== 'string' || !UUID.test(evidenceId)) return err({ code: 'invalid_input' });
  const evidence = await repository.findEvidenceForTriage(context, concernId, evidenceId);
  return evidence ? ok(evidence) : err({ code: 'not_found' });
}
