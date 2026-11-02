import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import { Pool } from 'pg';

function requiredDatabaseUrl(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`${name} is required to run the authentication persistence integration test`);
  return value;
}

const ownerUrl = requiredDatabaseUrl('DATABASE_OWNER_URL');
const appUrl = requiredDatabaseUrl('DATABASE_APP_URL');
const authUrl = requiredDatabaseUrl('DATABASE_AUTH_URL');

test('global authentication records stay isolated from organization and business data', async () => {
  const owner = new Pool({ connectionString: ownerUrl });
  const app = new Pool({ connectionString: appUrl });
  const auth = new Pool({ connectionString: authUrl });
  try {
    const roles = await owner.query<{
      rolname: string;
      rolsuper: boolean;
      rolbypassrls: boolean;
      owns_auth_schema: boolean;
    }>(`SELECT r.rolname, r.rolsuper, r.rolbypassrls,
      EXISTS (SELECT 1 FROM pg_namespace n WHERE n.nspname = 'auth' AND n.nspowner = r.oid) AS owns_auth_schema
      FROM pg_roles r WHERE r.rolname = 'wyatt_auth'`);
    assert.deepEqual(roles.rows, [{ rolname: 'wyatt_auth', rolsuper: false, rolbypassrls: false, owns_auth_schema: false }]);

    const privileges = await owner.query<{
      auth_schema: boolean;
      auth_user_select: boolean;
      auth_account_insert: boolean;
      app_auth_schema: boolean;
      auth_platform_schema: boolean;
    }>(`SELECT
      has_schema_privilege('wyatt_auth', 'auth', 'USAGE') AS auth_schema,
      has_table_privilege('wyatt_auth', 'auth."user"', 'SELECT') AS auth_user_select,
      has_table_privilege('wyatt_auth', 'auth.account', 'INSERT') AS auth_account_insert,
      has_schema_privilege('wyatt_app', 'auth', 'USAGE') AS app_auth_schema,
      has_schema_privilege('wyatt_auth', 'platform', 'USAGE') AS auth_platform_schema`);
    assert.deepEqual(privileges.rows[0], {
      auth_schema: true,
      auth_user_select: true,
      auth_account_insert: true,
      app_auth_schema: false,
      auth_platform_schema: false,
    });

    const authRole = await auth.query<{ current_user: string }>('SELECT current_user');
    assert.equal(authRole.rows[0]?.current_user, 'wyatt_auth');
    await assert.rejects(
      auth.query('SELECT 1 FROM platform.outbox LIMIT 0'),
      (error: { code?: string }) => error.code === '42501',
      'the authentication role must not read platform work records',
    );
    await assert.rejects(
      app.query('SELECT 1 FROM auth."user" LIMIT 0'),
      (error: { code?: string }) => error.code === '42501',
      'the business application role must not read global identity records',
    );
  } finally {
    await Promise.all([owner.end(), app.end(), auth.end()]);
  }
});
