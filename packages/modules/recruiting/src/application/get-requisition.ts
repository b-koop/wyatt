import { err, ok, type ExecutionContext, type Result } from '@wyatt/kernel';
import type { Requisition } from '../contracts.ts';
import type { RequisitionRepository } from './ports.ts';

export async function getRequisition(
  context: ExecutionContext,
  requisitionId: string,
  repository: RequisitionRepository,
): Promise<Result<Requisition>> {
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(requisitionId)) return err({ code: 'invalid_input' });
  if (context.principal.kind !== 'user') return err({ code: 'forbidden' });

  const requisition = await repository.get(context.organizationId, requisitionId);
  if (!requisition) return err({ code: 'not_found' });
  if (context.principal.id !== requisition.hiringManagerId
    && !context.principal.permissions.includes('recruiting.requisition.read')) {
    return err({ code: 'forbidden' });
  }
  return ok(requisition);
}
