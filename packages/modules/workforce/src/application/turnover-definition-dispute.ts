import { err, ok, type ExecutionContext } from '@wyatt/kernel';
import { isDateOnly } from '../domain/employee-profile-status.ts';

export type PrepareTurnoverDefinitionDisputeInput = {
  reportId: string;
  periodStart: string;
  periodEnd: string;
  selectedDefinition: string;
  alternateDefinition: string;
  ownerPrincipalId: string;
};

export type TurnoverDefinitionDispute = PrepareTurnoverDefinitionDisputeInput & {
  comparison: 'withheld_pending_owner_review';
};

export interface TurnoverDefinitionDisputeRepository {
  record(context: ExecutionContext, input: PrepareTurnoverDefinitionDisputeInput): Promise<boolean>;
  listAssigned(context: ExecutionContext): Promise<readonly TurnoverDefinitionDispute[]>;
}

function text(value: unknown, max: number) {
  return typeof value === 'string' && value.length <= max && !value.includes('\0') ? value.trim() || undefined : undefined;
}

export async function prepareTurnoverDefinitionDispute(
  context: ExecutionContext, input: unknown, repository: TurnoverDefinitionDisputeRepository,
) {
  if (context.principal.kind !== 'user' || !context.principal.permissions.includes('workforce.turnover_report.prepare')) {
    return err({ code: 'forbidden' });
  }
  if (!input || typeof input !== 'object') return err({ code: 'invalid_input' });
  const data = input as Record<string, unknown>;
  const { reportId, periodStart, periodEnd } = data;
  const selectedDefinition = text(data.selectedDefinition, 1000);
  const alternateDefinition = text(data.alternateDefinition, 1000);
  const ownerPrincipalId = text(data.ownerPrincipalId, 200);
  if (typeof reportId !== 'string' || !/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(reportId)
    || typeof periodStart !== 'string' || !isDateOnly(periodStart) || typeof periodEnd !== 'string'
    || !isDateOnly(periodEnd) || periodEnd < periodStart || !selectedDefinition || !alternateDefinition
    || selectedDefinition === alternateDefinition || !ownerPrincipalId) return err({ code: 'invalid_input' });

  const dispute = { reportId, periodStart, periodEnd, selectedDefinition, alternateDefinition, ownerPrincipalId };
  return await repository.record(context, dispute)
    ? ok({ ...dispute, comparison: 'withheld_pending_owner_review' as const }) : err({ code: 'conflict' });
}

export async function listAssignedTurnoverDefinitionDisputes(context: ExecutionContext, repository: TurnoverDefinitionDisputeRepository) {
  if (context.principal.kind !== 'user' || !context.principal.permissions.includes('workforce.turnover_definition.review')) {
    return err({ code: 'forbidden' });
  }
  return ok(await repository.listAssigned(context));
}
