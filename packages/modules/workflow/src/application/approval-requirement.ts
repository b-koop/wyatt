import { err, ok, type ExecutionContext, type Result } from '@wyatt/kernel';
import { MANAGE_APPROVAL_POLICY_PERMISSION, type ApprovalRequirement, type ConfigureApprovalRequirementInput } from '../contracts.ts';

export interface ApprovalRequirementRepository {
  create(
    organizationId: ExecutionContext['organizationId'],
    input: ConfigureApprovalRequirementInput,
    configuredByPrincipalId: ExecutionContext['principal']['id'],
    configuredAt: Date,
  ): Promise<ApprovalRequirement | undefined>;
}

export async function configureApprovalRequirement(
  context: ExecutionContext,
  input: unknown,
  repository: ApprovalRequirementRepository,
): Promise<Result<ApprovalRequirement>> {
  if (context.principal.kind !== 'user'
    || !context.principal.permissions.includes(MANAGE_APPROVAL_POLICY_PERMISSION)) {
    return err({ code: 'forbidden' });
  }
  if (!isConfigureInput(input)) return err({ code: 'invalid_input' });
  const requirement = await repository.create(context.organizationId, input, context.principal.id, context.now);
  if (!requirement) return err({ code: 'conflict' });
  return ok(requirement);
}

function isConfigureInput(value: unknown): value is ConfigureApprovalRequirementInput {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return false;
  const input = value as Record<string, unknown>;
  const keys = ['action', 'name', 'approverPrincipalId'];
  return Object.keys(input).length === keys.length
    && keys.every((key) => key in input)
    && isAction(input.action)
    && isSafeText(input.name)
    && typeof input.approverPrincipalId === 'string'
    && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(input.approverPrincipalId);
}

function isAction(value: unknown): value is string {
  return typeof value === 'string' && /^[a-z][a-z0-9]*(\.[a-z][a-z0-9_-]*)+$/.test(value);
}

function isSafeText(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0 && !/[\u0000-\u001f\u007f]/.test(value);
}
