import { err, ok, type ExecutionContext } from '@wyatt/kernel';

export type RegisterWorkplaceDeviceInput = { assetReference: string; assignedPrincipalId: string; supportOwnerPrincipalId?: string };
export type AssessWorkplaceDeviceIncidentInput = { incidentId: string; responseEntitlements: readonly string[]; exposedInformationCategories?: readonly string[] };
export type WorkplaceDeviceIncidentStatus = { incidentId: string; assetReference: string; status: 'reported' | 'assessed'; supportOwnerPrincipalId?: string };
export type WorkplaceDeviceIncident = WorkplaceDeviceIncidentStatus & { responseEntitlements: readonly string[] | null; exposedInformationCategories?: readonly string[] };

type ReturnedDeviceDisposition = 'available' | 'inspection_required' | 'retired';
export type ReceiveWorkplaceDeviceInput = { assetReference: string; custodyLocation: string; disposition: ReturnedDeviceDisposition };
export type WorkplaceDeviceInventory = { assetReference: string } & (
  | {
      custody: { kind: 'assigned'; principalId: string };
      disposition: 'in_use';
      custodyConfirmedAt?: Date;
      supportOwnerPrincipalId?: string;
      handoff?: WorkplaceDeviceHandoff;
    }
  | { custody: { kind: 'organization'; location: string }; disposition: ReturnedDeviceDisposition; receivedAt: Date }
);

export type ReportWorkplaceDeviceHandoffInput = {
  assetReference: string;
  handoffReference: string;
  serialNumber: string;
};

export type WorkplaceDeviceHandoff = {
  handoffReference: string;
  serialNumber: string;
  reportedAt: Date;
  reportedBy: string;
  status: 'awaiting_acknowledgement' | 'acknowledged' | 'disputed';
  acknowledgedAt?: Date;
  acknowledgedBy?: string;
  discrepancy?: { kind: 'not_received' | 'serial_mismatch'; reportedAt: Date; reportedBy: string; reportedSerialNumber?: string };
};

export type AcknowledgeOwnWorkplaceDeviceHandoffInput = { assetReference: string; serialNumber: string };
export type ReportOwnWorkplaceDeviceHandoffDiscrepancyInput = {
  assetReference: string;
  kind: 'not_received' | 'serial_mismatch';
  reportedSerialNumber?: string;
};

export type WorkplaceDeviceReturnStatus = { assetReference: string; handedOffAt: Date } & (
  | { status: 'awaiting_receipt' }
  | { status: 'received'; receivedAt: Date }
);

export interface WorkplaceDeviceIncidentRepository {
  reportHandoff(context: ExecutionContext, input: ReportWorkplaceDeviceHandoffInput): Promise<boolean>;
  acknowledgeOwnHandoff(context: ExecutionContext, input: AcknowledgeOwnWorkplaceDeviceHandoffInput): Promise<boolean>;
  reportOwnHandoffDiscrepancy(context: ExecutionContext, input: ReportOwnWorkplaceDeviceHandoffDiscrepancyInput): Promise<boolean>;
  recordOwnReturnHandoff(context: ExecutionContext, assetReference: string): Promise<boolean>;
  findOwnReturnStatus(context: ExecutionContext, assetReference: string): Promise<WorkplaceDeviceReturnStatus | undefined>;
  confirmReceipt(context: ExecutionContext, assetReference: string): Promise<boolean>;
  receiveReturn(context: ExecutionContext, input: ReceiveWorkplaceDeviceInput): Promise<boolean>;
  findInventory(context: ExecutionContext, assetReference: string): Promise<WorkplaceDeviceInventory | undefined>;
  findOwnInventory(context: ExecutionContext, assetReference: string): Promise<WorkplaceDeviceInventory | undefined>;
  register(context: ExecutionContext, input: RegisterWorkplaceDeviceInput): Promise<boolean>;
  report(context: ExecutionContext, assetReference: string): Promise<string | undefined>;
  assess(context: ExecutionContext, input: AssessWorkplaceDeviceIncidentInput): Promise<boolean>;
  findOwn(context: ExecutionContext, id: string): Promise<WorkplaceDeviceIncidentStatus | undefined>;
  findForResponse(context: ExecutionContext, id: string): Promise<WorkplaceDeviceIncident | undefined>;
}

const uuid = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
function fields(input: unknown) {
  return input && typeof input === 'object' ? input as Record<string, unknown> : {};
}
function readText(value: unknown) {
  return typeof value === 'string' && value.length <= 200 && !value.includes('\0') ? value.trim() || undefined : undefined;
}
function readTextList(input: unknown) {
  if (!Array.isArray(input) || input.length > 200) return undefined;
  const values = new Set<string>();
  for (const item of input) {
    const value = readText(item);
    if (!value) return undefined;
    values.add(value);
  }
  return [...values].sort();
}

function hasPermission(context: ExecutionContext, permission: string) {
  return context.principal.kind === 'user' && context.principal.permissions.includes(permission);
}

export async function registerWorkplaceDevice(context: ExecutionContext, input: unknown, repository: WorkplaceDeviceIncidentRepository) {
  if (!hasPermission(context, 'access.workplace_device.register')) return err({ code: 'forbidden' });
  const data = fields(input);
  const assetReference = readText(data.assetReference);
  const { assignedPrincipalId, supportOwnerPrincipalId } = data;
  if (!assetReference || typeof assignedPrincipalId !== 'string' || !uuid.test(assignedPrincipalId)
      || (supportOwnerPrincipalId !== undefined && (typeof supportOwnerPrincipalId !== 'string' || !uuid.test(supportOwnerPrincipalId)))) {
    return err({ code: 'invalid_input' });
  }
  return await repository.register(context, {
    assetReference, assignedPrincipalId: assignedPrincipalId.toLowerCase(), supportOwnerPrincipalId: supportOwnerPrincipalId?.toLowerCase(),
  })
    ? ok(true as const) : err({ code: 'conflict' });
}

export async function reportWorkplaceDeviceHandoff(
  context: ExecutionContext,
  input: unknown,
  repository: WorkplaceDeviceIncidentRepository,
) {
  if (!hasPermission(context, 'access.workplace_device.handoff.report')) return err({ code: 'forbidden' });
  const data = fields(input);
  const assetReference = readText(data.assetReference);
  const handoffReference = readText(data.handoffReference);
  const serialNumber = readText(data.serialNumber);
  if (!assetReference || !handoffReference || !serialNumber) return err({ code: 'invalid_input' });
  return await repository.reportHandoff(context, { assetReference, handoffReference, serialNumber })
    ? ok(true as const)
    : err({ code: 'conflict' });
}

export async function acknowledgeOwnWorkplaceDeviceHandoff(context: ExecutionContext, input: unknown, repository: WorkplaceDeviceIncidentRepository) {
  if (context.principal.kind !== 'user') return err({ code: 'forbidden' });
  const data = fields(input);
  const assetReference = readText(data.assetReference);
  const serialNumber = readText(data.serialNumber);
  if (!assetReference || !serialNumber) return err({ code: 'invalid_input' });
  return await repository.acknowledgeOwnHandoff(context, { assetReference, serialNumber })
    ? ok(true as const) : err({ code: 'conflict' });
}

export async function reportOwnWorkplaceDeviceHandoffDiscrepancy(context: ExecutionContext, input: unknown, repository: WorkplaceDeviceIncidentRepository) {
  if (context.principal.kind !== 'user') return err({ code: 'forbidden' });
  const data = fields(input);
  const assetReference = readText(data.assetReference);
  const kind = data.kind;
  const reportedSerialNumber = data.reportedSerialNumber === undefined ? undefined : readText(data.reportedSerialNumber);
  if (!assetReference || (kind !== 'not_received' && kind !== 'serial_mismatch')
      || (kind === 'serial_mismatch' && !reportedSerialNumber)
      || (kind === 'not_received' && data.reportedSerialNumber !== undefined)) return err({ code: 'invalid_input' });
  return await repository.reportOwnHandoffDiscrepancy(context, { assetReference, kind, reportedSerialNumber })
    ? ok(true as const) : err({ code: 'conflict' });
}

export async function reportLostWorkplaceDevice(context: ExecutionContext, input: unknown, repository: WorkplaceDeviceIncidentRepository) {
  if (context.principal.kind !== 'user') return err({ code: 'forbidden' });
  const assetReference = readText(fields(input).assetReference);
  if (!assetReference) return err({ code: 'invalid_input' });
  const incidentId = await repository.report(context, assetReference);
  return incidentId ? ok(incidentId) : err({ code: 'not_found' });
}

export async function assessWorkplaceDeviceIncident(context: ExecutionContext, input: unknown, repository: WorkplaceDeviceIncidentRepository) {
  if (!hasPermission(context, 'access.workplace_device.assess')) return err({ code: 'forbidden' });
  const { incidentId, responseEntitlements: entitlements, exposedInformationCategories: categories } = fields(input);
  const responseEntitlements = readTextList(entitlements);
  const exposedInformationCategories = categories === undefined ? undefined : readTextList(categories);
  if (typeof incidentId !== 'string' || !uuid.test(incidentId) || !responseEntitlements
      || (categories !== undefined && !exposedInformationCategories)) return err({ code: 'invalid_input' });
  return await repository.assess(context, { incidentId, responseEntitlements, exposedInformationCategories })
    ? ok(true as const) : err({ code: 'conflict' });
}

export async function getWorkplaceDeviceIncident(context: ExecutionContext, input: unknown, repository: WorkplaceDeviceIncidentRepository) {
  if (!hasPermission(context, 'access.workplace_device.assess')) return err({ code: 'forbidden' });
  const { incidentId } = fields(input);
  if (typeof incidentId !== 'string' || !uuid.test(incidentId)) return err({ code: 'invalid_input' });
  const incident = await repository.findForResponse(context, incidentId);
  return incident ? ok(incident) : err({ code: 'not_found' });
}

export async function getOwnWorkplaceDeviceIncidentStatus(context: ExecutionContext, input: unknown, repository: WorkplaceDeviceIncidentRepository) {
  if (context.principal.kind !== 'user') return err({ code: 'forbidden' });
  const { incidentId } = fields(input);
  if (typeof incidentId !== 'string' || !uuid.test(incidentId)) return err({ code: 'invalid_input' });
  const incident = await repository.findOwn(context, incidentId);
  return incident ? ok(incident) : err({ code: 'not_found' });
}

export async function receiveWorkplaceDeviceReturn(context: ExecutionContext, input: unknown, repository: WorkplaceDeviceIncidentRepository) {
  if (!hasPermission(context, 'access.workplace_device.receive_return')) return err({ code: 'forbidden' });
  const data = fields(input);
  const assetReference = readText(data.assetReference);
  const custodyLocation = readText(data.custodyLocation);
  const { disposition } = data;
  if (!assetReference || !custodyLocation ||
    (disposition !== 'available' && disposition !== 'inspection_required' && disposition !== 'retired')) {
    return err({ code: 'invalid_input' });
  }
  return await repository.receiveReturn(context, { assetReference, custodyLocation, disposition }) ? ok(true as const) : err({ code: 'conflict' });
}

export async function getWorkplaceDeviceInventory(context: ExecutionContext, input: unknown, repository: WorkplaceDeviceIncidentRepository) {
  if (!hasPermission(context, 'access.workplace_device.receive_return')) return err({ code: 'forbidden' });
  const assetReference = readText(fields(input).assetReference);
  if (!assetReference) return err({ code: 'invalid_input' });
  const asset = await repository.findInventory(context, assetReference);
  return asset ? ok(asset) : err({ code: 'not_found' });
}

export async function getOwnWorkplaceDeviceInventory(context: ExecutionContext, input: unknown, repository: WorkplaceDeviceIncidentRepository) {
  if (context.principal.kind !== 'user') return err({ code: 'forbidden' });
  const assetReference = readText(fields(input).assetReference);
  if (!assetReference) return err({ code: 'invalid_input' });
  const asset = await repository.findOwnInventory(context, assetReference);
  return asset ? ok(asset) : err({ code: 'not_found' });
}

export async function confirmOwnWorkplaceDeviceReceipt(context: ExecutionContext, input: unknown, repository: WorkplaceDeviceIncidentRepository) {
  if (context.principal.kind !== 'user') return err({ code: 'forbidden' });
  const assetReference = readText(fields(input).assetReference);
  if (!assetReference) return err({ code: 'invalid_input' });
  return await repository.confirmReceipt(context, assetReference) ? ok(true as const) : err({ code: 'not_found' });
}

export async function recordOwnWorkplaceDeviceReturnHandoff(context: ExecutionContext, input: unknown, repository: WorkplaceDeviceIncidentRepository) {
  if (context.principal.kind !== 'user') return err({ code: 'forbidden' });
  const assetReference = readText(fields(input).assetReference);
  if (!assetReference) return err({ code: 'invalid_input' });
  return await repository.recordOwnReturnHandoff(context, assetReference) ? ok(true as const) : err({ code: 'not_found' });
}

export async function getOwnWorkplaceDeviceReturnStatus(context: ExecutionContext, input: unknown, repository: WorkplaceDeviceIncidentRepository) {
  if (context.principal.kind !== 'user') return err({ code: 'forbidden' });
  const assetReference = readText(fields(input).assetReference);
  if (!assetReference) return err({ code: 'invalid_input' });
  const status = await repository.findOwnReturnStatus(context, assetReference);
  return status ? ok(status) : err({ code: 'not_found' });
}
