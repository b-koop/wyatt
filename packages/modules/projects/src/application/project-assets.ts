import { err, ok, type ExecutionContext } from '@wyatt/kernel';
import { fields, readCalendarDate, readId, readNonNegativeInteger, readText, readTextList } from './input.ts';
import type { ProjectPlansRepository } from './project-plans.ts';

export type RegisterProjectAssetInput = { assetId: string; name: string; supportedUses: string[] };

export type AssignProjectAssetInput = {
  assetId: string;
  planId: string;
  taskIndex: number;
  custodianPrincipalId: string;
  intendedUse: string;
  reviewDate: string;
};

type Assignment = Omit<AssignProjectAssetInput, 'assetId'> & { assignedAt: Date };

export type ProjectAsset = RegisterProjectAssetInput & (
  | { status: 'available'; assignment: null }
  | { status: 'assigned'; assignment: Assignment }
);

export type RecordProjectAssetHandoffInput = {
  assetId: string;
  fromCustodianPrincipalId: string;
  toCustodianPrincipalId: string;
};

export type ProjectAssetHandoff = RecordProjectAssetHandoffInput & {
  id: string;
  recordedByPrincipalId: string;
  handedOffAt: Date;
};

export interface ProjectAssetsRepository {
  register(context: ExecutionContext, input: RegisterProjectAssetInput): Promise<boolean>;
  read(context: ExecutionContext, assetId: string): Promise<ProjectAsset | undefined>;
  assign(context: ExecutionContext, input: AssignProjectAssetInput): Promise<boolean>;
  recordHandoff(context: ExecutionContext, input: RecordProjectAssetHandoffInput): Promise<boolean>;
  readHandoffHistory(context: ExecutionContext, assetId: string): Promise<ProjectAssetHandoff[]>;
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

  const asset = await repository.read(context, assetId);
  const plan = await plans.read(context, planId);
  if (!asset || !plan?.deliverables[taskIndex]) return err({ code: 'not_found' });
  if (plan.status !== 'approved' || !asset.supportedUses.includes(intendedUse)) return err({ code: 'conflict' });
  if (asset.status === 'available') {
    if (reviewDate < context.now.toISOString().slice(0, 10)) return err({ code: 'invalid_input' });
    if (await plans.readCloseout(context, planId)) return err({ code: 'conflict' });
  }

  const assigned = await repository.assign(context, { assetId, planId, taskIndex, custodianPrincipalId, intendedUse, reviewDate });
  return assigned ? ok(true as const) : err({ code: 'conflict' });
}

export async function getProjectAsset(context: ExecutionContext, input: unknown, repository: ProjectAssetsRepository) {
  const { principal } = context;
  if (principal.kind !== 'user' || !principal.permissions.some((permission) => permission === managePermission || permission === readPermission)) {
    return err({ code: 'forbidden' });
  }
  const assetId = readId(fields(input).assetId);
  if (!assetId) return err({ code: 'invalid_input' });

  const asset = await repository.read(context, assetId);
  return asset ? ok(asset) : err({ code: 'not_found' });
}

export async function recordProjectAssetHandoff(
  context: ExecutionContext, input: unknown, repository: ProjectAssetsRepository,
) {
  if (context.principal.kind !== 'user' || !context.principal.permissions.includes(managePermission)) {
    return err({ code: 'forbidden' });
  }
  const data = fields(input);
  const assetId = readId(data.assetId);
  const fromCustodianPrincipalId = readId(data.fromCustodianPrincipalId);
  const toCustodianPrincipalId = readId(data.toCustodianPrincipalId);
  if (!assetId || !fromCustodianPrincipalId || !toCustodianPrincipalId
    || fromCustodianPrincipalId === toCustodianPrincipalId) {
    return err({ code: 'invalid_input' });
  }

  const asset = await repository.read(context, assetId);
  if (!asset) return err({ code: 'not_found' });
  if (asset.status !== 'assigned' || asset.assignment.custodianPrincipalId !== fromCustodianPrincipalId) {
    return err({ code: 'conflict' });
  }
  const recorded = await repository.recordHandoff(context, {
    assetId, fromCustodianPrincipalId, toCustodianPrincipalId,
  });
  return recorded ? ok(true as const) : err({ code: 'conflict' });
}

export async function getProjectAssetHandoffHistory(
  context: ExecutionContext, input: unknown, repository: ProjectAssetsRepository,
) {
  const { principal } = context;
  if (principal.kind !== 'user'
    || !principal.permissions.some((permission) => permission === managePermission || permission === readPermission)) {
    return err({ code: 'forbidden' });
  }
  const assetId = readId(fields(input).assetId);
  if (!assetId) return err({ code: 'invalid_input' });
  if (!await repository.read(context, assetId)) return err({ code: 'not_found' });
  return ok(await repository.readHandoffHistory(context, assetId));
}
