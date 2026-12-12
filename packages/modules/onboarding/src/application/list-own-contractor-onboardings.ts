import { err, ok, type ExecutionContext } from '@wyatt/kernel';
import type { OwnContractorOnboardingSummary } from '../contracts.js';

export interface OwnContractorOnboardingReader {
  listOwn(context: ExecutionContext): Promise<readonly OwnContractorOnboardingSummary[]>;
}

export async function listOwnContractorOnboardings(context: ExecutionContext, reader: OwnContractorOnboardingReader) {
  if (context.principal.kind !== 'user') return err({ code: 'forbidden' });
  return ok(await reader.listOwn(context));
}
