import { drizzle, type NodePgDatabase } from 'drizzle-orm/node-postgres';
import { Pool, type PoolClient } from 'pg';
import type { ExecutionContext } from '@wyatt/kernel';
import * as schema from './schema.ts';

type PlatformSchema = typeof schema;
export type DatabaseTransaction = NodePgDatabase<PlatformSchema>;
export type OrganizationClient = PoolClient;
export interface Database { readonly pool: Pool; readonly orm: DatabaseTransaction; close(): Promise<void> }
export function createDatabase(connectionString: string): Database {
  const pool = new Pool({ connectionString });
  return { pool, orm: drizzle(pool, { schema }), close: () => pool.end() };
}
export async function withOrganization<T>(db: Database, ctx: Pick<ExecutionContext, 'organizationId'>, callback: (tx: NodePgDatabase<PlatformSchema>, client: PoolClient) => Promise<T>): Promise<T> {
  const client = await db.pool.connect();
  try {
    await client.query('BEGIN');
    await client.query("SELECT set_config('app.organization_id', $1, true)", [ctx.organizationId]);
    const result = await callback(drizzle(client, { schema }), client);
    await client.query('COMMIT');
    return result;
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally { client.release(); }
}


export interface ClaimedWork { kind: 'outbox' | 'job' | 'delivery'; organizationId: string; id: string; eventId: string; name: string; target?: string; payload: unknown; attempts: number }
export async function claimPlatformWork(db: Database): Promise<ClaimedWork | undefined> {
  const client = await db.pool.connect();
  try {
    await client.query('BEGIN');
    const queries = [
      `UPDATE platform.outbox AS target SET claimed_at=now() WHERE (target.organization_id,target.id)=(SELECT candidate.organization_id,candidate.id FROM platform.outbox candidate WHERE candidate.completed_at IS NULL AND candidate.dead_lettered_at IS NULL AND candidate.available_at<=now() AND (candidate.claimed_at IS NULL OR candidate.claimed_at<now()-interval '5 minutes') AND NOT EXISTS (SELECT 1 FROM platform.outbox prior WHERE prior.organization_id=candidate.organization_id AND prior.aggregate_id=candidate.aggregate_id AND prior.completed_at IS NULL AND prior.dead_lettered_at IS NULL AND (prior.occurred_at,prior.id)<(candidate.occurred_at,candidate.id)) ORDER BY candidate.occurred_at,candidate.id FOR UPDATE OF candidate SKIP LOCKED LIMIT 1) RETURNING 'outbox' AS kind,target.organization_id AS "organizationId",target.id,target.event_id AS "eventId",target.event_type AS name,target.payload,target.attempts`,
      `UPDATE platform.jobs SET claimed_at=now() WHERE (organization_id,id)=(SELECT organization_id,id FROM platform.jobs WHERE completed_at IS NULL AND dead_lettered_at IS NULL AND available_at<=now() AND (claimed_at IS NULL OR claimed_at<now()-interval '5 minutes') ORDER BY available_at FOR UPDATE SKIP LOCKED LIMIT 1) RETURNING 'job' AS kind,organization_id AS "organizationId",id,id AS "eventId",name,payload,attempts`,
      `UPDATE platform.deliveries SET claimed_at=now() WHERE (organization_id,id)=(SELECT organization_id,id FROM platform.deliveries WHERE completed_at IS NULL AND dead_lettered_at IS NULL AND available_at<=now() AND (claimed_at IS NULL OR claimed_at<now()-interval '5 minutes') ORDER BY available_at FOR UPDATE SKIP LOCKED LIMIT 1) RETURNING 'delivery' AS kind,organization_id AS "organizationId",id,event_id AS "eventId",'delivery' AS name,target,payload,attempts`,
    ];
    for (const query of queries) {
      const result = await client.query<ClaimedWork>(query);
      if (result.rows[0]) { await client.query('COMMIT'); return result.rows[0]; }
    }
    await client.query('COMMIT');
    return undefined;
  } catch (error) { await client.query('ROLLBACK'); throw error; }
  finally { client.release(); }
}

export async function processClaimedWork<T>(db: Database, work: ClaimedWork, handler: (tx: DatabaseTransaction, client: OrganizationClient) => Promise<T>): Promise<boolean> {
  return withOrganization(db, { organizationId: work.organizationId as ExecutionContext['organizationId'] }, async (tx, client) => {
    const handlerKey = work.kind === 'delivery' ? `delivery:${work.id}` : work.name;
    const inserted = await client.query('INSERT INTO platform.inbox (organization_id,handler,event_id,processed_at) VALUES ($1,$2,$3,now()) ON CONFLICT DO NOTHING RETURNING event_id', [work.organizationId, handlerKey, work.eventId]);
    if (!inserted.rowCount) {
      await markWorkComplete(client, work);
      return false;
    }
    await handler(tx, client);
    await markWorkComplete(client, work);
    return true;
  });
}
async function markWorkComplete(client: PoolClient, work: ClaimedWork): Promise<void> {
  const table = work.kind === 'outbox' ? 'outbox' : work.kind === 'job' ? 'jobs' : 'deliveries';
  await client.query(`UPDATE platform.${table} SET completed_at=now(),claimed_at=NULL WHERE organization_id=$1 AND id=$2`, [work.organizationId, work.id]);
}
export async function recordWorkFailure(db: Database, work: ClaimedWork): Promise<void> {
  const nextAttempt = work.attempts + 1;
  const dead = nextAttempt >= 10;
  const delay = Math.min(1_000 * 2 ** (nextAttempt - 1), 900_000);
  const table = work.kind === 'outbox' ? 'outbox' : work.kind === 'job' ? 'jobs' : 'deliveries';
  await withOrganization(db, { organizationId: work.organizationId as ExecutionContext['organizationId'] }, async (_tx, client) => {
    await client.query(`UPDATE platform.${table} SET attempts=$3,claimed_at=NULL,available_at=now()+($4 * interval '1 millisecond'),dead_lettered_at=CASE WHEN $5 THEN now() ELSE NULL END WHERE organization_id=$1 AND id=$2`, [work.organizationId, work.id, nextAttempt, delay, dead]);
  });
}
