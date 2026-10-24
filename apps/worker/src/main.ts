import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { claimPlatformWork, createDatabase, processClaimedWork, recordWorkFailure, type ClaimedWork, type DatabaseTransaction, type OrganizationClient } from '@wyatt/db';
import type { ExecutionContext } from '@wyatt/kernel';

export type WorkHandler = (work: ClaimedWork, ctx: ExecutionContext, tx: DatabaseTransaction, client: OrganizationClient) => Promise<void>;
export async function runWorker(workerUrl: string, appUrl: string, handlers: Readonly<Record<string, WorkHandler>>, signal?: AbortSignal): Promise<void> {
  const workerDb = createDatabase(workerUrl);
  const appDb = createDatabase(appUrl);
  try {
    while (!signal?.aborted) {
      const work = await claimPlatformWork(workerDb);
      if (!work) {
        const { promise, resolve } = Promise.withResolvers<void>();
        setTimeout(resolve, 500);
        await promise;
        continue;
      }
      const handler = handlers[work.name];
      if (!handler) {
        await recordWorkFailure(appDb, work);
        continue;
      }
      const ctx: ExecutionContext = {
        organizationId: work.organizationId as ExecutionContext['organizationId'],
        principal: { id: 'worker' as ExecutionContext['principal']['id'], kind: 'client', permissions: [] },
        now: new Date(),
      };
      try {
        await processClaimedWork(appDb, work, (tx, client) => handler(work, ctx, tx, client));
      } catch {
        await recordWorkFailure(appDb, work);
      }
    }
  } finally {
    await Promise.all([workerDb.close(), appDb.close()]);
  }
}
const entryPoint = process.argv[1] && pathToFileURL(resolve(process.argv[1])).href === import.meta.url;
if (entryPoint) {
  const workerUrl = process.env.WORKER_DATABASE_URL;
  const appUrl = process.env.DATABASE_URL;
  const handlerModulePath = process.env.WORKER_HANDLERS_MODULE;
  if (!workerUrl || !appUrl || !handlerModulePath) throw new Error('WORKER_DATABASE_URL, DATABASE_URL, and WORKER_HANDLERS_MODULE are required');
  // Handler modules are runtime-selected plugins; a static import cannot select the configured module.
  const loaded = await import(pathToFileURL(resolve(handlerModulePath)).href) as { handlers?: Readonly<Record<string, WorkHandler>> };
  if (!loaded.handlers || Object.keys(loaded.handlers).length === 0) throw new Error('Worker handler module must export a non-empty handlers registry');
  const controller = new AbortController();
  process.once('SIGINT', () => controller.abort());
  process.once('SIGTERM', () => controller.abort());
  await runWorker(workerUrl, appUrl, loaded.handlers, controller.signal);
}
