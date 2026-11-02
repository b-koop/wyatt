import type { DatabaseTransaction } from '@wyatt/db';
import type { ExecutionContext, Result } from '@wyatt/kernel';
import { normalizeOrganizationBaseDomain } from './contracts.ts';
import { createWorkspace } from './application/create-workspace.ts';
import { getWorkspace } from './application/get-workspace.ts';
import { PostgresWorkspaceRepository } from './infrastructure/postgres-workspace-repository.ts';
import { configureContractorInvitationExpiry } from './application/configure-contractor-invitation-expiry.ts';
import { getContractorInvitationExpiry } from './application/get-contractor-invitation-expiry.ts';

interface OrganizationUnitOfWork {
  readonly transaction: unknown;
  readonly context: ExecutionContext;
  readonly approvalGate?: (input: unknown) => Promise<unknown>;
  readonly outbox?: (event: unknown) => Promise<void>;
}

export function createOrganizationModule(options: { readonly baseDomain: string }) {
  const baseDomain = normalizeOrganizationBaseDomain(options.baseDomain);
  const repository = (uow: OrganizationUnitOfWork) =>
    new PostgresWorkspaceRepository(uow.transaction as DatabaseTransaction);

  return {
    operations: {
      getWorkspace: async (context: ExecutionContext, _input: unknown, uow: OrganizationUnitOfWork): Promise<Result<unknown>> =>
        getWorkspace(context, repository(uow), baseDomain),
      configureContractorInvitationExpiry: async (context: ExecutionContext, input: unknown, uow: OrganizationUnitOfWork): Promise<Result<unknown>> => {
        if (typeof input !== 'object' || input === null || Array.isArray(input) || !('expiryDays' in input) || typeof input.expiryDays !== 'number') {
          return { ok: false, error: { code: 'invalid_input' } };
        }
        return configureContractorInvitationExpiry(context, input.expiryDays, repository(uow));
      },
      getContractorInvitationExpiry: async (context: ExecutionContext, _input: unknown, uow: OrganizationUnitOfWork): Promise<Result<unknown>> =>
        getContractorInvitationExpiry(context, repository(uow)),
    },
    bootstrapOperations: {
      createWorkspace: async (context: ExecutionContext, input: unknown, uow: OrganizationUnitOfWork): Promise<Result<unknown>> =>
        createWorkspace(context, input, repository(uow), baseDomain),
    },
  } as const;
}
