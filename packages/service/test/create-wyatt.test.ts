import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import { createWyatt } from '../src/index.js';
import type { Database } from '@wyatt/db';
import { ok, type ExecutionContext } from '@wyatt/kernel';

function databaseAdapter(): Database {
  const client = {
    async query() { return { rows: [], rowCount: 0 }; },
    release() {},
  };
  return { pool: { async connect() { return client; } } } as unknown as Database;
}

test('registered service operations receive one organization unit of work', async () => {
  const ctx: ExecutionContext = { organizationId: 'organization-a' as ExecutionContext['organizationId'], principal: { id: 'principal-a' as ExecutionContext['principal']['id'], kind: 'user', permissions: [] }, now: new Date() };
  let operationTransaction: unknown;
  let approvalTransaction: unknown;
  let outboxTransaction: unknown;
  const wyatt = createWyatt({
    database: databaseAdapter(),
    approvalGate: async (transaction) => { approvalTransaction = transaction; return { requestId: 'request-a' }; },
    outbox: async (transaction) => { outboxTransaction = transaction; },
    modules: { sample: { operations: { save: async (context, input, uow) => {
      assert.equal(context.organizationId, ctx.organizationId);
      assert.equal(uow.context, context);
      operationTransaction = uow.transaction;
      await uow.approvalGate(input);
      await uow.outbox(input);
      return ok(input);
    } } } },
  });
  const result = await wyatt.sample.save(ctx, { value: 7 });
  assert.deepEqual(result, { ok: true, value: { value: 7 } });
  assert.ok(operationTransaction);
  assert.equal(approvalTransaction, operationTransaction);
  assert.equal(outboxTransaction, operationTransaction);
  assert.throws(() => (wyatt as Record<string, unknown>).missing, /Module is not registered: missing/);
  assert.throws(() => (wyatt.sample as Record<string, unknown>).missing, /Operation is not registered: sample\.missing/);
});
