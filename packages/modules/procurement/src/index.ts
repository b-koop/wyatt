import { approvePurchaseRequest } from './application/approve-purchase-request.ts';
import { proposeSupplier } from './application/propose-supplier.ts';
import { PostgresSupplierProposalRepository } from './infrastructure/postgres-supplier-proposal-repository.ts';
import type { DatabaseTransaction } from '@wyatt/db';
import { submitBusinessNeedRequest } from './application/submit-business-need-request.ts';
import { PostgresBusinessNeedRequestRepository } from './infrastructure/postgres-business-need-request-repository.ts';

export type {
  BusinessNeedRequest,
  PurchaseRequestApproval,
  ProposedSupplier,
  ProposeSupplierInput,
  SubmitBusinessNeedRequestInput,
} from './contracts.js';

export function createProcurementModule() {
  return {
    operations: {
      approvePurchaseRequest: async (
        context: Parameters<typeof approvePurchaseRequest>[0],
        input: unknown,
        uow: { readonly transaction: unknown },
      ) => approvePurchaseRequest(context, input, new PostgresBusinessNeedRequestRepository(uow.transaction as DatabaseTransaction)),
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
