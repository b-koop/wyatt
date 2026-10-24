import type { ExecutionContext, Result } from '@wyatt/kernel';
import { withOrganization, type Database } from '@wyatt/db';

export interface UnitOfWork {
  readonly transaction: unknown;
  readonly context: ExecutionContext;
  readonly approvalGate: (input: unknown) => Promise<unknown>;
  readonly outbox: (event: unknown) => Promise<void>;
}
export type Operation = (ctx: ExecutionContext, input: unknown, uow: UnitOfWork) => Promise<Result<unknown>>;
export interface ModuleDefinition { readonly operations: Readonly<Record<string, Operation>> }
export interface WyattAdapters {
  readonly database: Database;
  readonly modules?: Readonly<Record<string, ModuleDefinition>>;
  readonly approvalGate: (transaction: unknown, ctx: ExecutionContext, input: unknown) => Promise<unknown>;
  readonly outbox: (transaction: unknown, ctx: ExecutionContext, event: unknown) => Promise<void>;
}
type PublicOperation = (ctx: ExecutionContext, input: unknown) => Promise<Result<unknown>>;
export type Wyatt = Readonly<Record<string, Readonly<Record<string, PublicOperation>>>>;

export function createWyatt(adapters: WyattAdapters): Wyatt {
  if (!adapters?.database || !adapters.approvalGate || !adapters.outbox) throw new Error('createWyatt requires database, approvalGate, and outbox adapters');
  const registered: Record<string, Record<string, PublicOperation>> = {};
  for (const [moduleName, module] of Object.entries(adapters.modules ?? {})) {
    const operations: Record<string, PublicOperation> = {};
    for (const [operationName, operation] of Object.entries(module.operations)) {
      operations[operationName] = (ctx, input) => withOrganization(adapters.database, ctx, (transaction) => operation(ctx, input, {
        transaction,
        context: ctx,
        approvalGate: (request) => adapters.approvalGate(transaction, ctx, request),
        outbox: (event) => adapters.outbox(transaction, ctx, event),
      }));
    }
    registered[moduleName] = operations;
  }
  return new Proxy(registered, {
    get(modules, moduleName: string) {
      if (typeof moduleName !== 'string' || !(moduleName in modules)) throw new Error(`Module is not registered: ${String(moduleName)}`);
      return new Proxy(modules[moduleName]!, {
        get(operations, operationName: string) {
          if (typeof operationName !== 'string' || !(operationName in operations)) throw new Error(`Operation is not registered: ${moduleName}.${String(operationName)}`);
          return operations[operationName];
        },
      });
    },
  });
}
