import { err, ok, type ExecutionContext, type Result } from '@wyatt/kernel';
import { MANAGE_APPROVAL_POLICY_PERMISSION, type ApprovalGroup, type ApprovalPolicy, type ApprovalRule, type ConfigureApprovalGroupInput, type ConfigureApprovalPolicyInput } from '../contracts.ts';

export interface ApprovalPolicyConfigurationRepository {
  createGroup(organizationId: ExecutionContext['organizationId'], input: ConfigureApprovalGroupInput, configuredBy: ExecutionContext['principal']['id'], configuredAt: Date): Promise<ApprovalGroup | undefined>;
  savePolicy(organizationId: ExecutionContext['organizationId'], input: ConfigureApprovalPolicyInput, configuredBy: ExecutionContext['principal']['id'], configuredAt: Date): Promise<ApprovalPolicy | undefined>;
}

export async function configureApprovalGroup(context: ExecutionContext, input: unknown, repository: ApprovalPolicyConfigurationRepository): Promise<Result<ApprovalGroup>> {
  if (!canConfigure(context)) return err({ code: 'forbidden' });
  if (!isGroupInput(input)) return err({ code: 'invalid_input' });
  const group = await repository.createGroup(context.organizationId, input, context.principal.id, context.now);
  return group ? ok(group) : err({ code: 'conflict' });
}

export async function configureApprovalPolicy(context: ExecutionContext, input: unknown, repository: ApprovalPolicyConfigurationRepository): Promise<Result<ApprovalPolicy>> {
  if (!canConfigure(context)) return err({ code: 'forbidden' });
  if (!isPolicyInput(input)) return err({ code: 'invalid_input' });
  const policy = await repository.savePolicy(context.organizationId, input, context.principal.id, context.now);
  return policy ? ok(policy) : err({ code: 'invalid_input' });
}

function canConfigure(context: ExecutionContext): boolean {
  return context.principal.kind === 'user' && context.principal.permissions.includes(MANAGE_APPROVAL_POLICY_PERMISSION);
}

function isGroupInput(value: unknown): value is ConfigureApprovalGroupInput {
  if (!isObject(value) || Object.keys(value).length !== 2 || !isSafeText(value.name)
    || !Array.isArray(value.approverPrincipalIds) || value.approverPrincipalIds.length === 0) return false;
  const members = value.approverPrincipalIds;
  return members.every(isUuid) && new Set(members).size === members.length;
}

function isPolicyInput(value: unknown): value is ConfigureApprovalPolicyInput {
  return isObject(value) && Object.keys(value).length === 2 && isAction(value.action) && isRule(value.expression);
}

function isRule(value: unknown): value is ApprovalRule {
  if (!isObject(value)) return false;
  const keys = Object.keys(value);
  if ('groupId' in value) return keys.length === 2 && keys.includes('groupId') && keys.includes('mode')
    && isUuid(value.groupId) && (value.mode === 'allOf' || value.mode === 'oneOf');
  if (keys.length !== 1) return false;
  if ('allOf' in value || 'oneOf' in value) {
    const key = 'allOf' in value ? 'allOf' : 'oneOf';
    return Array.isArray(value[key]) && value[key].length > 0 && value[key].every(isRule);
  }
  return false;
}
function isObject(value: unknown): value is Record<string, unknown> { return typeof value === 'object' && value !== null && !Array.isArray(value); }
function isUuid(value: unknown): value is string { return typeof value === 'string' && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value); }
function isAction(value: unknown): value is string { return typeof value === 'string' && /^[a-z][a-z0-9]*(\.[a-z][a-z0-9_-]*)+$/.test(value); }
function isSafeText(value: unknown): value is string { return typeof value === 'string' && value.trim().length > 0 && !/[\u0000-\u001f\u007f]/.test(value); }
