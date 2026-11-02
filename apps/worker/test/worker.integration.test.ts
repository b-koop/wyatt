import { strict as assert } from 'node:assert';
import { randomUUID } from 'node:crypto';
import { test } from 'node:test';
import { createDatabase, processClaimedWork, claimPlatformWork, recordWorkFailure, withOrganization } from '@wyatt/db';
import type { ClaimedWork } from '@wyatt/db';
import type { ExecutionContext } from '@wyatt/kernel';

function requiredDatabaseUrl(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`${name} is required to run the worker integration test`);
  return value;
}
const workerUrl = requiredDatabaseUrl('WORKER_DATABASE_URL');
const appUrl = requiredDatabaseUrl('DATABASE_URL');
test('worker claims once, deduplicates redelivery and dead-letters after ten failures', async () => {
  const workerDb = createDatabase(workerUrl);
  const appDb = createDatabase(appUrl);
  const organizationId = randomUUID() as ExecutionContext['organizationId'];
  const eventId = randomUUID();
  const eventRowId = randomUUID();
  const jobId = randomUUID();
  const ctx: ExecutionContext = {
    organizationId,
    principal: { id: 'test-worker' as ExecutionContext['principal']['id'], kind: 'client', permissions: [] },
    now: new Date(),
  };
  const claimExpectedWork = async (kind: ClaimedWork['kind'], id: string) => {
    const claimed = await claimPlatformWork(workerDb);
    assert.ok(claimed, 'queued platform work must be claimable');
    assert.equal(claimed.kind, kind, 'worker claimed an unexpected work category');
    assert.equal(claimed.id, id, 'worker claimed unexpected work');
    return claimed;
  };
  try {
    const role = await workerDb.pool.query<{ current_user: string; rolsuper: boolean; rolbypassrls: boolean }>('SELECT current_user, (SELECT rolsuper FROM pg_roles WHERE rolname=current_user) AS rolsuper, (SELECT rolbypassrls FROM pg_roles WHERE rolname=current_user) AS rolbypassrls');
    assert.equal(role.rows[0]?.current_user, 'wyatt_worker');
    assert.equal(role.rows[0]?.rolsuper, false, 'worker connection must not be superuser');
    assert.equal(role.rows[0]?.rolbypassrls, false, 'worker connection must not bypass RLS');
    await withOrganization(appDb, ctx, async (_tx, client) => {
      await client.query('INSERT INTO platform.outbox (organization_id,id,aggregate_id,event_id,event_type,payload,occurred_at) VALUES ($1,$2,$3,$4,$5,$6,now())', [organizationId, eventRowId, randomUUID(), eventId, 'worker.test.once', '{}']);
      await client.query('INSERT INTO platform.jobs (organization_id,id,name,payload,available_at) VALUES ($1,$2,$3,$4,now())', [organizationId, jobId, `worker.retry.${jobId}`, '{}']);
    });
    const claimed = await claimExpectedWork('outbox', eventRowId);
    let effects = 0;
    assert.equal(await processClaimedWork(appDb, claimed, async (_tx, client) => {
      effects += 1;
      await client.query("UPDATE platform.outbox SET payload=payload || '{\"processed\":true}'::jsonb WHERE organization_id=$1 AND id=$2", [organizationId, eventRowId]);
    }), true);
    assert.equal(await processClaimedWork(appDb, claimed, async () => { effects += 1; }), false, 'redelivery must be deduplicated');
    assert.equal(effects, 1);
    const completed = await withOrganization(appDb, ctx, async (_tx, client) => client.query('SELECT completed_at,payload FROM platform.outbox WHERE organization_id=$1 AND id=$2', [organizationId, eventRowId]));
    assert.ok(completed.rows[0]?.completed_at, 'successful work completion must persist');
    assert.equal(completed.rows[0]?.payload.processed, true, 'handler effect must commit with inbox and completion');

    for (let attempt = 1; attempt <= 10; attempt++) {
      await withOrganization(appDb, ctx, async (_tx, client) => client.query('UPDATE platform.jobs SET available_at=now() WHERE organization_id=$1 AND id=$2', [organizationId, jobId]));
      const failed = await claimExpectedWork('job', jobId);
      await assert.rejects(
        processClaimedWork(appDb, failed, async (_tx, client) => {
          const organization = await client.query<{ organization_id: string }>("SELECT current_setting('app.organization_id',true) AS organization_id");
          assert.equal(organization.rows[0]?.organization_id, organizationId, 'handler must run inside the claimed organization context');
          throw new Error('forced handler failure');
        }),
        /forced handler failure/,
      );
      await recordWorkFailure(appDb, failed);
    }
    const dead = await withOrganization(appDb, ctx, async (_tx, client) => client.query('SELECT attempts,dead_lettered_at FROM platform.jobs WHERE organization_id=$1 AND id=$2', [organizationId, jobId]));
    assert.equal(dead.rows[0]?.attempts, 10);
    assert.ok(dead.rows[0]?.dead_lettered_at, 'tenth failure must persist dead-letter state');
    const inbox = await withOrganization(appDb, ctx, async (_tx, client) => client.query('SELECT count(*)::int AS count FROM platform.inbox WHERE organization_id=$1 AND event_id=$2', [organizationId, eventId]));
    assert.equal(inbox.rows[0]?.count, 1, 'the processed event must be recorded in the inbox');
  } finally {
    await withOrganization(appDb, ctx, async (_tx, client) => {
      await client.query('DELETE FROM platform.inbox WHERE organization_id=$1', [organizationId]);
      await client.query('DELETE FROM platform.outbox WHERE organization_id=$1', [organizationId]);
      await client.query('DELETE FROM platform.jobs WHERE organization_id=$1', [organizationId]);
    });
    await Promise.all([workerDb.close(), appDb.close()]);
  }
});
