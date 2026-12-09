import { err, ok, type ExecutionContext } from '@wyatt/kernel';
import { fields, readCalendarDate, readId, readNonNegativeInteger, readText, readTextList } from './input.ts';
import type { ProjectPlanApproval, ProjectPlansRepository } from './project-plans.ts';

export type RegisterProjectAssetInput = { assetId: string; name: string; supportedUses: string[] };

export type AssignProjectAssetInput = {
  assetId: string;
  planId: string;
  taskIndex: number;
  custodianPrincipalId: string;
  intendedUse: string;
  reviewDate: string;
};

export type TransferProjectAssetInput = { assetId: string; nextCustodianPrincipalId: string };
export type ProjectAssetCustodyHandoff = {
  assetId: string;
  previousCustodianPrincipalId: string;
  nextCustodianPrincipalId: string;
  handedOffAt: Date;
  recordedBy: string;
};

type Assignment = Omit<AssignProjectAssetInput, 'assetId'> & { assignedAt: Date };

export type ProjectAsset = RegisterProjectAssetInput & (
  | { status: 'available'; assignment: null }
  | { status: 'assigned'; assignment: Assignment }
  | { status: 'maintenance'; assignment: null }
);

type Period = { from: string; through: string };

export type RecordProjectAssetMaintenanceInput = Period & { assetId: string; reason: string };
export type ReviewProjectAssetAvailabilityInput = Period & { assetId: string; planId: string };
export type ProjectAssetAvailability = ReviewProjectAssetAvailabilityInput & (
  | { available: true; constraint: null }
  | { available: false; constraint: { kind: 'assigned'; planId: string } | ({ kind: 'maintenance'; reason: string } & Period) }
);

export type ProjectAssetAlternativeInput = ReviewProjectAssetAvailabilityInput & {
  alternativeId: string;
  reason: string;
} & (
  | { kind: 'substitute'; substituteAssetId: string }
  | { kind: 'schedule_change'; revisedFrom: string; revisedThrough: string }
);

export type ProjectAssetAlternative = ProjectAssetAlternativeInput & {
  requestedAt: Date;
  status: 'pending_approval' | 'approved' | 'rejected';
};

type AlternativeRecord = Omit<ProjectAssetAlternative, 'status'> & ProjectAssetAlternativeInput;

export const PROJECT_ASSET_ALTERNATIVE_ACTION = 'projects.asset_alternative.approve';

export interface ProjectAssetsRepository {
  lock(context: ExecutionContext, assetId: string): Promise<void>;
  maintenance(context: ExecutionContext, assetId: string, period: Period): Promise<(Period & { reason: string }) | undefined>;
  recordMaintenance(context: ExecutionContext, input: RecordProjectAssetMaintenanceInput): Promise<boolean>;
  storeAlternative(context: ExecutionContext, input: ProjectAssetAlternativeInput): Promise<'created' | 'retry' | 'conflict'>;
  readAlternative(context: ExecutionContext, alternativeId: string): Promise<AlternativeRecord | undefined>;
  register(context: ExecutionContext, input: RegisterProjectAssetInput): Promise<boolean>;
  read(context: ExecutionContext, assetId: string): Promise<ProjectAsset | undefined>;
  assign(context: ExecutionContext, input: AssignProjectAssetInput): Promise<boolean>;
  transfer(context: ExecutionContext, input: TransferProjectAssetInput): Promise<'created' | 'retry' | 'conflict'>;
  readHandoffHistory(context: ExecutionContext, assetId: string): Promise<ProjectAssetCustodyHandoff[] | undefined>;
}

const managePermission = 'projects.asset.manage';
const readPermission = 'projects.asset.read';

export async function registerProjectAsset(context: ExecutionContext, input: unknown, repository: ProjectAssetsRepository) {
  if (context.principal.kind !== 'user' || !context.principal.permissions.includes(managePermission)) return err({ code: 'forbidden' });
  const data = fields(input);
  const assetId = readId(data.assetId);
  const name = readText(data.name);
  const supportedUses = readTextList(data.supportedUses);
  if (!assetId || !name || !supportedUses?.length) return err({ code: 'invalid_input' });

  const recorded = await repository.register(context, { assetId, name, supportedUses: [...new Set(supportedUses)].sort() });
  return recorded ? ok(true as const) : err({ code: 'conflict' });
}

export async function assignProjectAsset(
  context: ExecutionContext, input: unknown, repository: ProjectAssetsRepository, plans: Pick<ProjectPlansRepository, 'read' | 'readCloseout'>,
) {
  if (context.principal.kind !== 'user' || !context.principal.permissions.includes(managePermission)) return err({ code: 'forbidden' });
  const data = fields(input);
  const assetId = readId(data.assetId);
  const planId = readId(data.planId);
  const taskIndex = readNonNegativeInteger(data.taskIndex);
  const custodianPrincipalId = readId(data.custodianPrincipalId);
  const intendedUse = readText(data.intendedUse);
  const reviewDate = readCalendarDate(data.reviewDate);
  if (!assetId || !planId || taskIndex === undefined || !custodianPrincipalId || !intendedUse || !reviewDate) {
    return err({ code: 'invalid_input' });
  }

  await repository.lock(context, assetId);
  const asset = await repository.read(context, assetId);
  const plan = await plans.read(context, planId);
  if (!asset || !plan?.deliverables[taskIndex]) return err({ code: 'not_found' });
  if (plan.status !== 'approved' || !asset.supportedUses.includes(intendedUse)) return err({ code: 'conflict' });
  if (asset.status === 'available') {
    const today = context.now.toISOString().slice(0, 10);
    if (reviewDate < today) return err({ code: 'invalid_input' });
    const maintenance = await repository.maintenance(context, assetId, { from: today, through: reviewDate });
    if (maintenance) return err({ code: 'conflict', details: { reason: 'maintenance' } });
    if (await plans.readCloseout(context, planId)) return err({ code: 'conflict' });
  }

  const assigned = await repository.assign(context, { assetId, planId, taskIndex, custodianPrincipalId, intendedUse, reviewDate });
  return assigned ? ok(true as const) : err({ code: 'conflict' });
}

export async function transferProjectAsset(context: ExecutionContext, input: unknown, repository: ProjectAssetsRepository) {
  if (context.principal.kind !== 'user' || !context.principal.permissions.includes(managePermission)) return err({ code: 'forbidden' });
  const data = fields(input);
  const assetId = readId(data.assetId);
  const nextCustodianPrincipalId = readId(data.nextCustodianPrincipalId);
  if (!assetId || !nextCustodianPrincipalId) return err({ code: 'invalid_input' });
  const result = await repository.transfer(context, { assetId, nextCustodianPrincipalId });
  return result === 'conflict' ? err({ code: 'conflict' }) : ok(true as const);
}

export async function getProjectAssetHandoffHistory(context: ExecutionContext, input: unknown, repository: ProjectAssetsRepository) {
  if (context.principal.kind !== 'user' || !context.principal.permissions.some(permission => permission === managePermission || permission === readPermission)) {
    return err({ code: 'forbidden' });
  }
  const assetId = readId(fields(input).assetId);
  if (!assetId) return err({ code: 'invalid_input' });
  const history = await repository.readHandoffHistory(context, assetId);
  return history ? ok(history) : err({ code: 'not_found' });
}

export async function getProjectAsset(context: ExecutionContext, input: unknown, repository: ProjectAssetsRepository) {
  const { principal } = context;
  if (principal.kind !== 'user' || !principal.permissions.some((permission) => permission === managePermission || permission === readPermission)) {
    return err({ code: 'forbidden' });
  }
  const assetId = readId(fields(input).assetId);
  if (!assetId) return err({ code: 'invalid_input' });

  const asset = await repository.read(context, assetId);
  if (!asset) return err({ code: 'not_found' });
  if (asset.status === 'assigned') return ok(asset);
  const today = context.now.toISOString().slice(0, 10);
  const maintenance = await repository.maintenance(context, assetId, { from: today, through: today });
  return ok<ProjectAsset>(maintenance ? { ...asset, status: 'maintenance' } : asset);
}

function readPeriod(data: Record<string, unknown>): Period | undefined {
  const from = readCalendarDate(data.from);
  const through = readCalendarDate(data.through);
  return from && through && from <= through ? { from, through } : undefined;
}

function readReviewReference(data: Record<string, unknown>): ReviewProjectAssetAvailabilityInput | undefined {
  const assetId = readId(data.assetId);
  const planId = readId(data.planId);
  const period = readPeriod(data);
  return assetId && planId && period ? { assetId, planId, ...period } : undefined;
}

async function getAvailability(context: ExecutionContext, asset: ProjectAsset, reference: ReviewProjectAssetAvailabilityInput, repository: ProjectAssetsRepository): Promise<ProjectAssetAvailability> {
  if (asset.assignment && asset.assignment.assignedAt.toISOString().slice(0, 10) <= reference.through) {
    return { ...reference, available: false, constraint: { kind: 'assigned', planId: asset.assignment.planId } };
  }
  const maintenance = await repository.maintenance(context, reference.assetId, reference);
  return maintenance
    ? { ...reference, available: false, constraint: { kind: 'maintenance', ...maintenance } }
    : { ...reference, available: true, constraint: null };
}

export async function recordProjectAssetMaintenance(context: ExecutionContext, input: unknown, repository: ProjectAssetsRepository) {
  if (context.principal.kind !== 'user' || !context.principal.permissions.includes(managePermission)) return err({ code: 'forbidden' });
  const data = fields(input);
  const assetId = readId(data.assetId);
  const period = readPeriod(data);
  const reason = readText(data.reason);
  if (!assetId || !period || !reason) return err({ code: 'invalid_input' });

  await repository.lock(context, assetId);
  const asset = await repository.read(context, assetId);
  if (!asset) return err({ code: 'not_found' });
  if (asset.status === 'assigned') return err({ code: 'conflict' });
  const recorded = await repository.recordMaintenance(context, { assetId, ...period, reason });
  return recorded ? ok(true as const) : err({ code: 'conflict' });
}

export async function reviewProjectAssetAvailability(
  context: ExecutionContext, input: unknown, repository: ProjectAssetsRepository, plans: Pick<ProjectPlansRepository, 'read'>,
) {
  const { principal } = context;
  const operations = principal.permissions.includes(managePermission);
  if (principal.kind !== 'user' || (!operations && !principal.permissions.includes('projects.plan.submit'))) return err({ code: 'forbidden' });
  const reference = readReviewReference(fields(input));
  if (!reference) return err({ code: 'invalid_input' });
  const plan = await plans.read(context, reference.planId);
  if (!plan) return err({ code: 'not_found' });
  if (!operations && plan.ownerPrincipalId !== principal.id) return err({ code: 'forbidden' });
  const asset = await repository.read(context, reference.assetId);
  if (!asset) return err({ code: 'not_found' });
  return ok(await getAvailability(context, asset, reference, repository));
}

function readAlternative(data: Record<string, unknown>): ProjectAssetAlternativeInput | undefined {
  const reference = readReviewReference(data);
  const alternativeId = readId(data.alternativeId);
  const reason = readText(data.reason);
  if (!reference || !alternativeId || !reason) return undefined;
  if (data.kind === 'substitute') {
    const substituteAssetId = readId(data.substituteAssetId);
    if (substituteAssetId && substituteAssetId !== reference.assetId) {
      return { ...reference, alternativeId, reason, kind: data.kind, substituteAssetId };
    }
  }
  if (data.kind === 'schedule_change') {
    const revised = readPeriod({ from: data.revisedFrom, through: data.revisedThrough });
    if (revised && (revised.from !== reference.from || revised.through !== reference.through)) {
      return { ...reference, alternativeId, reason, kind: data.kind, revisedFrom: revised.from, revisedThrough: revised.through };
    }
  }
}

export async function requestProjectAssetAlternative(
  context: ExecutionContext, input: unknown, repository: ProjectAssetsRepository,
  plans: Pick<ProjectPlansRepository, 'read'>, workflow: ProjectPlanApproval,
) {
  if (context.principal.kind !== 'user' || !context.principal.permissions.includes('projects.plan.submit')) return err({ code: 'forbidden' });
  const request = readAlternative(fields(input));
  if (!request) return err({ code: 'invalid_input' });
  const plan = await plans.read(context, request.planId);
  if (!plan) return err({ code: 'not_found' });
  if (plan.ownerPrincipalId !== context.principal.id) return err({ code: 'forbidden' });
  if (plan.status !== 'approved') return err({ code: 'conflict' });

  const existing = await repository.readAlternative(context, request.alternativeId);
  if (existing) {
    const retry = await repository.storeAlternative(context, request);
    return retry === 'retry' ? ok(true as const) : err({ code: 'conflict' });
  }

  const asset = await repository.read(context, request.assetId);
  if (!asset) return err({ code: 'not_found' });
  if ((await getAvailability(context, asset, request, repository)).available) return err({ code: 'conflict' });
  if (request.kind === 'substitute') {
    const substitute = await repository.read(context, request.substituteAssetId);
    if (!substitute) return err({ code: 'not_found' });
    const availability = await getAvailability(context, substitute, { ...request, assetId: substitute.assetId }, repository);
    if (!availability.available || !substitute.supportedUses.some((use) => asset.supportedUses.includes(use))) return err({ code: 'conflict' });
  }

  const approval = { action: PROJECT_ASSET_ALTERNATIVE_ACTION, subjectId: request.alternativeId };
  const gate = fields(await workflow.approvalGate?.(approval));
  if (gate.configured !== true || !workflow.workflowApprovalRequest) return err({ code: 'conflict', details: { reason: 'approval_policy_missing' } });
  const result = await repository.storeAlternative(context, request);
  if (result === 'conflict') return err({ code: 'conflict' });
  if (result === 'created') await workflow.workflowApprovalRequest(approval);
  return ok(true as const);
}

export async function getProjectAssetAlternative(
  context: ExecutionContext, input: unknown, repository: ProjectAssetsRepository,
  plans: Pick<ProjectPlansRepository, 'read'>, workflow: ProjectPlanApproval,
) {
  const { principal } = context;
  const canReview = principal.permissions.includes('projects.plan.review');
  if (principal.kind !== 'user' || (!canReview && !principal.permissions.includes('projects.plan.submit'))) return err({ code: 'forbidden' });
  const alternativeId = readId(fields(input).alternativeId);
  if (!alternativeId) return err({ code: 'invalid_input' });
  const record = await repository.readAlternative(context, alternativeId);
  if (!record) return err({ code: 'not_found' });
  if (!canReview && (await plans.read(context, record.planId))?.ownerPrincipalId !== principal.id) return err({ code: 'forbidden' });
  const gate = fields(await workflow.approvalGate?.({ action: PROJECT_ASSET_ALTERNATIVE_ACTION, subjectId: alternativeId, asOf: context.now }));
  const status = gate.status === 'approved' || gate.status === 'rejected' ? gate.status : 'pending_approval';
  return ok<ProjectAssetAlternative>({ ...record, status });
}
