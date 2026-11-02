import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import { randomUUID } from 'node:crypto';
import { Pool } from 'pg';

function requiredDatabaseUrl(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`${name} is required to run the PostgreSQL RLS integration test`);
  return value;
}
const ownerUrl = requiredDatabaseUrl('DATABASE_OWNER_URL');
const appUrl = requiredDatabaseUrl('DATABASE_APP_URL');
test('Postgres organization policies fail closed and isolate organization writes', async () => {
  const owner = new Pool({ connectionString: ownerUrl });
  const app = new Pool({ connectionString: appUrl });
  const organizationA = randomUUID();
  const organizationB = randomUUID();
  const rowA = randomUUID();
  const rowB = randomUUID();
  try {
    const role = await app.query<{ current_user: string; rolsuper: boolean }>('SELECT current_user, (SELECT rolsuper FROM pg_roles WHERE rolname=current_user) AS rolsuper');
    assert.equal(role.rows[0]?.current_user, 'wyatt_app');
    assert.equal(role.rows[0]?.rolsuper, false, 'integration role must not be a superuser');
    for (const organizationId of [organizationA, organizationB]) {
      const client = await owner.connect();
      try {
        await client.query('BEGIN');
        await client.query("SELECT set_config('app.organization_id',$1,true)", [organizationId]);
        await client.query('INSERT INTO platform.outbox (organization_id,id,aggregate_id,event_id,event_type,payload,occurred_at) VALUES ($1,$2,$3,$4,$5,$6,now())', [organizationId, organizationId === organizationA ? rowA : rowB, randomUUID(), randomUUID(), 'catalog.test', '{}']);
        await client.query('COMMIT');
      } catch (error) { await client.query('ROLLBACK'); throw error; }
      finally { client.release(); }
    }
    const unset = await app.query('SELECT id FROM platform.outbox');
    assert.equal(unset.rowCount, 0, 'unset app.organization_id must return no rows');
    const client = await app.connect();
    try {
      await client.query('BEGIN');
      await client.query("SELECT set_config('app.organization_id',$1,true)", [organizationA]);
      const visible = await client.query('SELECT id FROM platform.outbox ORDER BY id');
      assert.deepEqual(visible.rows.map((row) => row.id), [rowA]);
      const changed = await client.query('UPDATE platform.outbox SET event_type=$1 WHERE organization_id=$2 AND id=$3 RETURNING id', ['tampered', organizationB, rowB]);
      assert.equal(changed.rowCount, 0, 'organization A must not update organization B rows');
      await assert.rejects(
        client.query('INSERT INTO platform.outbox (organization_id,id,aggregate_id,event_id,event_type,payload,occurred_at) VALUES ($1,$2,$3,$4,$5,$6,now())', [organizationB, randomUUID(), randomUUID(), randomUUID(), 'cross-organization', '{}']),
        (error: { code?: string }) => error.code === '42501',
        'organization A must not insert organization B rows',
      );
      await client.query('COMMIT');
    } catch (error) { await client.query('ROLLBACK'); throw error; }
    finally { client.release(); }
    const catalog = await app.query(`SELECT c.relname, c.relrowsecurity, c.relforcerowsecurity, r.rolname AS owner,
      EXISTS (SELECT 1 FROM pg_policies p WHERE p.schemaname=n.nspname AND p.tablename=c.relname) AS has_policy,
      NOT EXISTS (SELECT 1 FROM pg_index i JOIN LATERAL unnest(i.indkey) WITH ORDINALITY k(attnum,ord) ON true JOIN pg_attribute a ON a.attrelid=c.oid AND a.attnum=k.attnum WHERE i.indrelid=c.oid AND (i.indisprimary OR i.indisunique) AND k.ord=1 AND a.attname<>'organization_id') AS all_keys_lead_organization,
      (SELECT a.attname FROM pg_index i JOIN LATERAL unnest(i.indkey) WITH ORDINALITY k(attnum,ord) ON true JOIN pg_attribute a ON a.attrelid=c.oid AND a.attnum=k.attnum WHERE i.indrelid=c.oid AND i.indisprimary ORDER BY k.ord LIMIT 1) AS first_pk_column
      FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace JOIN pg_roles r ON r.oid=c.relowner
      WHERE n.nspname='platform' AND c.relkind='r' AND EXISTS (SELECT 1 FROM pg_attribute a WHERE a.attrelid=c.oid AND a.attname='organization_id' AND NOT a.attisdropped)`);
    assert.ok(catalog.rowCount && catalog.rowCount >= 4, 'all platform organization tables must be catalogued');
    for (const table of catalog.rows) {
      assert.equal(table.relrowsecurity, true, `${table.relname} must enable RLS`);
      assert.equal(table.relforcerowsecurity, true, `${table.relname} must force RLS`);
      assert.equal(table.has_policy, true, `${table.relname} must have an organization policy`);
      assert.equal(table.all_keys_lead_organization, true, `${table.relname} primary/unique keys must lead with organization_id`);
      assert.equal(table.first_pk_column, 'organization_id', `${table.relname} primary key must lead with organization_id`);
      assert.notEqual(table.owner, 'wyatt_app', `${table.relname} must not be owned by the app role`);
    }
    const unchanged = await app.connect();
    try {
      await unchanged.query('BEGIN');
      await unchanged.query("SELECT set_config('app.organization_id',$1,true)", [organizationB]);
      const row = await unchanged.query('SELECT event_type FROM platform.outbox WHERE organization_id=$1 AND id=$2', [organizationB, rowB]);
      assert.equal(row.rows[0]?.event_type, 'catalog.test', 'organization B data must remain unchanged');
      await unchanged.query('COMMIT');
    } catch (error) { await unchanged.query('ROLLBACK'); throw error; }
    finally { unchanged.release(); }
  } finally {
    for (const organizationId of [organizationA, organizationB]) {
      const client = await owner.connect();
      try {
        await client.query('BEGIN');
        await client.query("SELECT set_config('app.organization_id',$1,true)", [organizationId]);
        await client.query('DELETE FROM platform.outbox WHERE organization_id=$1', [organizationId]);
        await client.query('COMMIT');
      } finally { client.release(); }
    }
    await Promise.all([owner.end(), app.end()]);
  }
});
