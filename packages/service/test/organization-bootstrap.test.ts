import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import type { Database } from '@wyatt/db';
import { ok, type ExecutionContext, type Principal, type Result } from '@wyatt/kernel';
import { createWyatt, type ModuleDefinition } from '../src/index.js';

interface WorkspaceBootstrapApi {
  readonly bootstrap?: Readonly<Record<string, Readonly<Record<string, (principal: Principal, input: unknown) => Promise<Result<unknown>>>>>>;
}

function databaseAdapter(calls: { organizationId?: string; statements: string[] }): Database {
  const client = {
    async query(statement: string, values?: readonly unknown[]) {
      calls.statements.push(statement);
      if (statement.includes("set_config('app.organization_id'")) calls.organizationId = String(values?.[0]);
      return { rows: [], rowCount: 0 };
    },
    release() {},
  };
  return { pool: { async connect() { return client; } } } as unknown as Database;
}

test('workspace creation cannot be redirected to a caller-selected organization', async () => {
  const calls: { organizationId?: string; statements: string[] } = { statements: [] };
  let moduleOrganizationId: ExecutionContext['organizationId'] | undefined;
  const organizationModule = {
    operations: {},
    bootstrapOperations: {
      createWorkspace: async (context: ExecutionContext) => {
        moduleOrganizationId = context.organizationId;
        return ok({ created: true });
      },
    },
  } as unknown as ModuleDefinition;
  const wyatt = createWyatt({
    database: databaseAdapter(calls),
    modules: { organization: organizationModule },
  }) as unknown as WorkspaceBootstrapApi;

  const bootstrap = Object.getOwnPropertyDescriptor(wyatt, 'bootstrap')?.value as WorkspaceBootstrapApi['bootstrap'];
  assert.ok(bootstrap, 'the service must expose an organization bootstrap operation');
  const createWorkspace = bootstrap.organization?.createWorkspace;
  assert.equal(typeof createWorkspace, 'function');

  await createWorkspace!({ id: 'creator-a' as Principal['id'], kind: 'user', permissions: ['organization.create'] }, {
    name: 'Harbor Works',
    primaryOperatingJurisdiction: 'Ontario, Canada',
    organizationId: 'caller-selected-id',
  });

  assert.ok(moduleOrganizationId);
  assert.match(moduleOrganizationId, /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i);
  assert.equal(calls.organizationId, moduleOrganizationId, 'the module must run inside the transaction scoped to its generated organization');
  assert.notEqual(moduleOrganizationId, 'caller-selected-id');
  assert.equal(calls.statements[0], 'BEGIN');
  assert.equal(calls.statements.at(-1), 'COMMIT');
});
