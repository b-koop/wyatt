import { err, ok, type ExecutionContext, type Result } from '@wyatt/kernel';
import type { ShortlistDecision, ShortlistRepository } from './shortlist-ports.ts';

export async function getShortlistDecision(
  context: ExecutionContext,
  decisionId: string,
  repository: ShortlistRepository,
): Promise<Result<ShortlistDecision>> {
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(decisionId)) return err({ code: 'invalid_input' });
  if (context.principal.kind !== 'user') return err({ code: 'forbidden' });
  if (!context.principal.permissions.includes('recruiting.shortlist.read')) return err({ code: 'forbidden' });

  const decision = await repository.getDecision(context.organizationId, decisionId);
  if (!decision) return err({ code: 'not_found' });
  return ok(decision);
}
