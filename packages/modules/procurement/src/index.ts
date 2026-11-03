import { proposeSupplier } from './application/propose-supplier.ts';
import { PostgresSupplierProposalRepository } from './infrastructure/postgres-supplier-proposal-repository.ts';
import type { DatabaseTransaction } from '@wyatt/db';
import { submitBusinessNeedRequest } from './application/submit-business-need-request.ts';
import { PostgresBusinessNeedRequestRepository } from './infrastructure/postgres-business-need-request-repository.ts';

export type {
  BusinessNeedRequest,
  ProposedSupplier,
  ProposeSupplierInput,
  SubmitBusinessNeedRequestInput,
} from './contracts.js';

export function createProcurementModule() {
  return {
    operations: {
      submitBusinessNeedRequest: async (
        context: Parameters<typeof submitBusinessNeedRequest>[0],
        input: unknown,
        uow: { readonly transaction: unknown },
      ) => submitBusinessNeedRequest(
        context,
        input,
        new PostgresBusinessNeedRequestRepository(uow.transaction as DatabaseTransaction),
      ),
      proposeSupplier: async (
        context: Parameters<typeof proposeSupplier>[0],
        input: unknown,
        uow: { readonly transaction: unknown },
      ) => proposeSupplier(
        context,
        input,
        new PostgresSupplierProposalRepository(uow.transaction as DatabaseTransaction),
      ),
    },
  } as const;
}
