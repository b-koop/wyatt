import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { Pool, type PoolClient } from 'pg';

async function assertMigrationOwner(pool: Pool): Promise<PoolClient> {
  const client = await pool.connect();
  try {
    const role = await client.query<{ current_user: string }>('SELECT current_user');
    if (role.rows[0]?.current_user !== 'wyatt_owner') throw new Error('Migrations must run as wyatt_owner');
    return client;
  } catch (error) {
    client.release();
    throw error;
  }
}

export async function migrate(connectionString: string): Promise<void> {
  const pool = new Pool({ connectionString });
  let client: PoolClient;
  try { client = await assertMigrationOwner(pool); }
  catch (error) { await pool.end(); throw error; }
  try {
    await client.query('BEGIN');
    await client.query('CREATE SCHEMA IF NOT EXISTS platform');
    await client.query('CREATE TABLE IF NOT EXISTS platform.migrations (version text PRIMARY KEY, applied_at timestamptz NOT NULL DEFAULT now())');
    const applied = await client.query('SELECT 1 FROM platform.migrations WHERE version=$1', ['0001-platform']);
    if (!applied.rowCount) {
      const sql = await readFile(fileURLToPath(new URL('../migrations/0001-platform.sql', import.meta.url)), 'utf8');
      await client.query(sql);
      await client.query('INSERT INTO platform.migrations (version) VALUES ($1)', ['0001-platform']);
    }
    await client.query('COMMIT');
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
    await pool.end();
  }
}

export async function migrateModule(connectionString: string, schema: string, migrations: readonly { readonly version: string; readonly sql: string }[]): Promise<void> {
  if (!/^[a-z][a-z0-9_]*$/.test(schema)) throw new Error(`Invalid module schema name: ${schema}`);
  const pool = new Pool({ connectionString });
  let client: PoolClient;
  try { client = await assertMigrationOwner(pool); }
  catch (error) { await pool.end(); throw error; }
  try {
    await client.query(`CREATE SCHEMA IF NOT EXISTS "${schema}"`);
    await client.query(`CREATE TABLE IF NOT EXISTS "${schema}"._migrations (version text PRIMARY KEY, applied_at timestamptz NOT NULL DEFAULT now())`);
    for (const migration of migrations) {
      if (!/^[a-zA-Z0-9_-]+$/.test(migration.version)) throw new Error(`Invalid migration version: ${migration.version}`);
      await client.query('BEGIN');
      try {
        const exists = await client.query(`SELECT 1 FROM "${schema}"._migrations WHERE version=$1`, [migration.version]);
        if (!exists.rowCount) {
          await client.query(migration.sql);
          await client.query(`INSERT INTO "${schema}"._migrations (version) VALUES ($1)`, [migration.version]);
        }
        await client.query('COMMIT');
      } catch (error) {
        await client.query('ROLLBACK');
        throw error;
      }
    }
  } finally {
    client.release();
    await pool.end();
  }
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error('DATABASE_URL is required');
  await migrate(url);
}
