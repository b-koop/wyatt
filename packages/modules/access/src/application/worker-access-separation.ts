import { err, ok, type ExecutionContext } from '@wyatt/kernel';

export type RecordWorkerAccessSeparationInput = { workerPrincipalId: string; effectiveAt: Date };
export type ProcessWorkerAccessSeparationInput = { workerPrincipalId: string } & (
  | { credentials: 'delayed'; reason: string }
  | { credentials: 'removed'; confirmationReference: string }
);
export type WorkerAccessRemoval = {
  workerPrincipalId: string;
  accountStatus: 'disabled_in_access_service';
  credentialRemoval: { status: 'delayed'; reason: string; responsiblePrincipalId: string }
    | { status: 'removed'; confirmationReference: string };
};

export type SoftwareAccessSeparationReview = {
  workerPrincipalId: string;
  reviewedAt: Date;
  assignments: readonly { entitlement: string; status: 'released'; effectiveAt: Date }[];
};

export type WorkerAccessRemovalInventory = WorkerAccessRemoval & {
  assignments: SoftwareAccessSeparationReview['assignments'];
};

export interface WorkerAccessSeparationRepository {
  findRemovalInventory(context: ExecutionContext, workerPrincipalId: string): Promise<WorkerAccessRemovalInventory | undefined>;
  reviewSoftwareAccess(context: ExecutionContext, workerPrincipalId: string): Promise<void>;
  findSoftwareAccessReview(context: ExecutionContext, workerPrincipalId: string): Promise<SoftwareAccessSeparationReview | undefined>;
  recordSeparation(context: ExecutionContext, input: RecordWorkerAccessSeparationInput): Promise<boolean>;
  processSeparation(context: ExecutionContext, input: ProcessWorkerAccessSeparationInput): Promise<boolean>;
  findRemoval(context: ExecutionContext, workerPrincipalId: string): Promise<WorkerAccessRemoval | undefined>;
}

function readPrincipal(input: unknown) {
  const id = input && typeof input === 'object' && 'workerPrincipalId' in input ? input.workerPrincipalId : undefined;
  return typeof id === 'string' && id.length <= 200 && id.trim() === id && !id.includes('\0') && id ? id : undefined;
}
function readText(value: unknown) {
  return typeof value === 'string' && value.length <= 1000 && !value.includes('\0') ? value.trim() || undefined : undefined;
}
function hasPermission(context: ExecutionContext, permission: string) {
  return context.principal.kind === 'user' && context.principal.permissions.includes(permission);
}

export async function recordWorkerAccessSeparation(context: ExecutionContext, input: unknown, repository: WorkerAccessSeparationRepository) {
  if (!hasPermission(context, 'access.worker_separation.record')) return err({ code: 'forbidden' });
  const workerPrincipalId = readPrincipal(input);
  const effectiveAt = input && typeof input === 'object' && 'effectiveAt' in input ? input.effectiveAt : undefined;
  if (!workerPrincipalId || !(effectiveAt instanceof Date) || !Number.isFinite(effectiveAt.getTime())) return err({ code: 'invalid_input' });
  return await repository.recordSeparation(context, { workerPrincipalId, effectiveAt }) ? ok(true as const) : err({ code: 'conflict' });
}

export async function processWorkerAccessSeparation(context: ExecutionContext, input: unknown, repository: WorkerAccessSeparationRepository) {
  if (!hasPermission(context, 'access.worker_separation.process')) return err({ code: 'forbidden' });
  const workerPrincipalId = readPrincipal(input);
  if (!workerPrincipalId || !input || typeof input !== 'object') return err({ code: 'invalid_input' });
  const { credentials, reason: delay, confirmationReference: confirmation } = input as Record<string, unknown>;
  let processing: ProcessWorkerAccessSeparationInput;
  if (credentials === 'delayed') {
    const reason = readText(delay);
    if (!reason) return err({ code: 'invalid_input' });
    processing = { workerPrincipalId, credentials, reason };
  } else if (credentials === 'removed') {
    const confirmationReference = readText(confirmation);
    if (!confirmationReference) return err({ code: 'invalid_input' });
    processing = { workerPrincipalId, credentials, confirmationReference };
  } else {
    return err({ code: 'invalid_input' });
  }
  return await repository.processSeparation(context, processing) ? ok(true as const) : err({ code: 'conflict' });
}

export async function getWorkerAccessRemoval(context: ExecutionContext, input: unknown, repository: WorkerAccessSeparationRepository) {
  if (!hasPermission(context, 'access.worker_separation.process')) return err({ code: 'forbidden' });
  const workerPrincipalId = readPrincipal(input);
  if (!workerPrincipalId) return err({ code: 'invalid_input' });
  const removal = await repository.findRemoval(context, workerPrincipalId);
  return removal ? ok(removal) : err({ code: 'not_found' });
}

export async function reviewSoftwareAccessAtSeparation(context: ExecutionContext, input: unknown, repository: WorkerAccessSeparationRepository) {
  if (!hasPermission(context, 'access.worker_separation.software_review')) return err({ code: 'forbidden' });
  const workerPrincipalId = readPrincipal(input);
  if (!workerPrincipalId) return err({ code: 'invalid_input' });
  await repository.reviewSoftwareAccess(context, workerPrincipalId);
  const review = await repository.findSoftwareAccessReview(context, workerPrincipalId);
  return review ? ok(review) : err({ code: 'not_found' });
}

export async function getSoftwareAccessSeparationReview(context: ExecutionContext, input: unknown, repository: WorkerAccessSeparationRepository) {
  if (!hasPermission(context, 'access.worker_separation.software_review')) return err({ code: 'forbidden' });
  const workerPrincipalId = readPrincipal(input);
  if (!workerPrincipalId) return err({ code: 'invalid_input' });
  const review = await repository.findSoftwareAccessReview(context, workerPrincipalId);
  return review ? ok(review) : err({ code: 'not_found' });
}

export async function getWorkerAccessRemovalInventory(context: ExecutionContext, input: unknown, repository: WorkerAccessSeparationRepository) {
  if (!hasPermission(context, 'access.worker_separation.process')) return err({ code: 'forbidden' });
  const workerPrincipalId = readPrincipal(input);
  if (!workerPrincipalId) return err({ code: 'invalid_input' });
  const inventory = await repository.findRemovalInventory(context, workerPrincipalId);
  return inventory ? ok(inventory) : err({ code: 'not_found' });
}
