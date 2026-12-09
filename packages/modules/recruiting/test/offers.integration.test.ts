import { strict as assert } from 'node:assert';
import { randomUUID } from 'node:crypto';
import { test } from 'node:test';
import { createDatabase, withOrganization } from '@wyatt/db';
import type { ExecutionContext } from '@wyatt/kernel';
import { migrateModule } from '@wyatt/db/migrate';
import { organizationMigrations } from '@wyatt/organization/migrations';
import { recruitingMigrations } from '../src/migrations.js';
import { PostgresOfferRepository } from '../src/infrastructure/postgres-offer-repository.js';

const ownerUrl = process.env.DATABASE_OWNER_URL;
const appUrl = process.env.DATABASE_APP_URL;
if (!ownerUrl || !appUrl) throw new Error('DATABASE_OWNER_URL and DATABASE_APP_URL are required for recruiting offer integration tests');

test('Postgres offer records enforce tenant RLS, immutable terms, and one-time conditional token consumption', async () => {
  await migrateModule(ownerUrl, 'organization', organizationMigrations);
  await migrateModule(ownerUrl, 'recruiting', recruitingMigrations);
  const owner = createDatabase(ownerUrl);
  const app = createDatabase(appUrl);
  const organizationA = randomUUID() as ExecutionContext['organizationId'];
  const organizationB = randomUUID() as ExecutionContext['organizationId'];
  const recruiter = randomUUID();
  const candidate = randomUUID() as ExecutionContext['principal']['id'];
  const requisition = randomUUID();
  const vacancy = randomUUID();
  const tokenHash = 'a'.repeat(64);
  const respondBy = new Date(Date.now() + 60_000);
  const at = new Date();
  try {
    for (const organizationId of [organizationA, organizationB]) {
      await withOrganization(owner, { organizationId }, async (_transaction, client) => {
        await client.query('INSERT INTO organization.workspaces (organization_id,name,primary_operating_jurisdiction,created_by_principal_id) VALUES ($1,$2,$3,$4)', [organizationId, 'Offer integration', 'United States', recruiter]);
      });
    }
    await withOrganization(owner, { organizationId: organizationA }, async (_transaction, client) => {
      await client.query(`INSERT INTO recruiting.requisitions (organization_id,id,role_title,approved_budget_reference,location,hiring_manager_id,status,opened_at,opened_by_principal_id)
        VALUES ($1,$2,'Engineer','budget','Remote',$3,'sourcing',$4,$3)`, [organizationA, requisition, recruiter, at]);
      await client.query(`INSERT INTO recruiting.vacancies (organization_id,id,requisition_id,essential_criteria,application_steps,application_route,access_needs_contact,published_at)
        VALUES ($1,$2,$3,'["Experience"]','["Apply"]','https://example.test','access@example.test',$4)`, [organizationA, vacancy, requisition, at]);
    });
    const created = await withOrganization(app, { organizationId: organizationA }, async (transaction) => {
      const repo = new PostgresOfferRepository(transaction);
      const application = await repo.submitApplication(organizationA, vacancy, candidate, 'candidate@example.test', at);
      if (!application || application === 'closed') assert.fail('The candidate application must be recorded before selection.');
      assert.equal(application.verifiedEmail, 'candidate@example.test');
      const actualDecision = await repo.recordSelection(organizationA, application.id, 'selected', recruiter as never, at);
      if (!actualDecision || actualDecision === 'already_decided') assert.fail('The application must receive its final selection decision.');
      const terms = await repo.createTerms(organizationA, actualDecision.id, 'Offer', 'Exact document bytes', respondBy, at);
      assert.ok(terms);
      const sent = await repo.send(organizationA, terms, tokenHash, at);
      assert.ok(sent);
      return { application, decision: actualDecision, terms, sent };
    });
    assert.ok(created);
    const isolated = await withOrganization(app, { organizationId: organizationB }, async (transaction) =>
      new PostgresOfferRepository(transaction).getTerms(organizationB, created.terms.id));
    assert.equal(isolated, undefined);
    const unscoped = await app.pool.query('SELECT id FROM recruiting.offer_terms WHERE id=$1', [created.terms.id]);
    assert.equal(unscoped.rowCount, 0);
    await assert.rejects(withOrganization(app, { organizationId: organizationA }, async (_transaction, client) =>
      client.query('UPDATE recruiting.offer_terms SET title=$1 WHERE organization_id=$2 AND id=$3', ['Tampered', organizationA, created.terms.id])));
    await assert.rejects(withOrganization(app, { organizationId: organizationA }, async (_transaction, client) =>
      client.query('UPDATE recruiting.offers SET token_hash=$1 WHERE organization_id=$2 AND id=$3', ['b'.repeat(64), organizationA, created.sent.offerId])));
    await assert.rejects(withOrganization(app, { organizationId: organizationA }, async (_transaction, client) =>
      client.query('UPDATE recruiting.offers SET status=$1,responded_at=$2 WHERE organization_id=$3 AND id=$4', ['accepted', at, organizationA, created.sent.offerId])));
    const consumed = await withOrganization(app, { organizationId: organizationA }, async (transaction) =>
      new PostgresOfferRepository(transaction).respond(organizationA, created.sent.offerId, tokenHash, 'accepted', at));
    assert.deepEqual(consumed, { offerId: created.sent.offerId, status: 'accepted', respondedAt: at });
    const replay = await withOrganization(app, { organizationId: organizationA }, async (transaction) =>
      new PostgresOfferRepository(transaction).respond(organizationA, created.sent.offerId, tokenHash, 'declined', at));
    assert.equal(replay, undefined);
    const persisted = await withOrganization(app, { organizationId: organizationA }, async (_transaction, client) =>
      client.query<{ status: string; token_hash: string | null }>('SELECT status,token_hash FROM recruiting.offers WHERE organization_id=$1 AND id=$2', [organizationA, created.sent.offerId]));
    assert.deepEqual(persisted.rows, [{ status: 'accepted', token_hash: null }]);
  } finally {
    for (const organizationId of [organizationA, organizationB]) {
      await withOrganization(owner, { organizationId }, async (_transaction, client) => {
        await client.query('DELETE FROM organization.workspaces WHERE organization_id=$1', [organizationId]);
      });
    }
    await Promise.all([owner.close(), app.close()]);
  }
});
test('Postgres stores each candidate response state from the one-time offer link', async () => {
  const owner = createDatabase(ownerUrl!);
  const app = createDatabase(appUrl!);
  const organizationId = randomUUID() as ExecutionContext['organizationId'];
  const recruiter = randomUUID();
  const requisitionId = randomUUID();
  const vacancyId = randomUUID();
  const at = new Date();
  const respondBy = new Date(at.getTime() + 60_000);
  const responses = ['accepted', 'declined', 'requests_changes'] as const;
  try {
    await withOrganization(owner, { organizationId }, async (_transaction, client) => {
      await client.query('INSERT INTO organization.workspaces (organization_id,name,primary_operating_jurisdiction,created_by_principal_id) VALUES ($1,$2,$3,$4)', [organizationId, 'Offer response states', 'United States', recruiter]);
      await client.query(`INSERT INTO recruiting.requisitions (organization_id,id,role_title,approved_budget_reference,location,hiring_manager_id,status,opened_at,opened_by_principal_id)
        VALUES ($1,$2,'Engineer','budget','Remote',$3,'sourcing',$4,$3)`, [organizationId, requisitionId, recruiter, at]);
      await client.query(`INSERT INTO recruiting.vacancies (organization_id,id,requisition_id,essential_criteria,application_steps,application_route,access_needs_contact,published_at)
        VALUES ($1,$2,$3,'["Experience"]','["Apply"]','https://example.test','access@example.test',$4)`, [organizationId, vacancyId, requisitionId, at]);
    });
    for (const [index, response] of responses.entries()) {
      const tokenHash = (index + 1).toString(16).padStart(64, '0');
      const outcome = await withOrganization(app, { organizationId }, async (transaction) => {
        const repository = new PostgresOfferRepository(transaction);
        const application = await repository.submitApplication(organizationId, vacancyId, randomUUID() as ExecutionContext['principal']['id'], `candidate-${index}@example.test`, at);
        if (!application || application === 'closed') assert.fail('The candidate application must be recorded before selection.');
        const selection = await repository.recordSelection(organizationId, application.id, 'selected', recruiter as never, at);
        if (!selection || selection === 'already_decided') assert.fail('The application must receive a final selection decision.');
        const terms = await repository.createTerms(organizationId, selection.id, 'Offer', 'Exact document version', respondBy, at);
        if (!terms) assert.fail('The selected application must receive immutable offer terms.');
        const offer = await repository.send(organizationId, terms, tokenHash, at);
        if (!offer) assert.fail('The approved terms must create a pending offer.');
        const recorded = await repository.respond(organizationId, offer.offerId, tokenHash, response, at);
        return { offer, recorded };
      });
      assert.deepEqual(outcome.recorded, {
        offerId: outcome.offer.offerId,
        status: response,
        respondedAt: at,
      });
      assert.deepEqual(await withOrganization(app, { organizationId }, async (transaction) =>
        new PostgresOfferRepository(transaction).status(organizationId, outcome.offer.offerId)), outcome.recorded);
    }
  } finally {
    await withOrganization(owner, { organizationId }, async (_transaction, client) => {
      await client.query('DELETE FROM organization.workspaces WHERE organization_id=$1', [organizationId]);
    });
    await Promise.all([owner.close(), app.close()]);
  }
});

test('Postgres retains a withdrawn candidate application and prevents later selection', async () => {
  const owner = createDatabase(ownerUrl!);
  const app = createDatabase(appUrl!);
  const organizationId = randomUUID() as ExecutionContext['organizationId'];
  const recruiter = randomUUID();
  const candidate = randomUUID() as ExecutionContext['principal']['id'];
  const requisitionId = randomUUID();
  const vacancyId = randomUUID();
  const at = new Date();
  try {
    await migrateModule(ownerUrl!, 'organization', organizationMigrations);
    await migrateModule(ownerUrl!, 'recruiting', recruitingMigrations);
    await withOrganization(owner, { organizationId }, async (_transaction, client) => {
      await client.query('INSERT INTO organization.workspaces (organization_id,name,primary_operating_jurisdiction,created_by_principal_id) VALUES ($1,$2,$3,$4)', [organizationId, 'Withdrawal integration', 'United States', recruiter]);
      await client.query(`INSERT INTO recruiting.requisitions (organization_id,id,role_title,approved_budget_reference,location,hiring_manager_id,status,opened_at,opened_by_principal_id)
        VALUES ($1,$2,'Engineer','budget','Remote',$3,'sourcing',$4,$3)`, [organizationId, requisitionId, recruiter, at]);
      await client.query(`INSERT INTO recruiting.vacancies (organization_id,id,requisition_id,essential_criteria,application_steps,application_route,access_needs_contact,published_at)
        VALUES ($1,$2,$3,'["Experience"]','["Apply"]','https://example.test','access@example.test',$4)`, [organizationId, vacancyId, requisitionId, at]);
    });
    const application = await withOrganization(app, { organizationId }, async (transaction) => {
      const repo = new PostgresOfferRepository(transaction);
      const result = await repo.submitApplication(organizationId, vacancyId, candidate, 'candidate@example.test', at);
      if (!result || result === 'closed') assert.fail('The candidate application must be recorded before withdrawal.');
      return result;
    });
    const withdrawal = await withOrganization(app, { organizationId }, async (transaction) =>
      new PostgresOfferRepository(transaction).withdrawApplication(organizationId, application.id, candidate, at));
    assert.deepEqual(withdrawal, { applicationId: application.id, status: 'withdrawn', withdrawnAt: at });
    const repeated = await withOrganization(app, { organizationId }, async (transaction) =>
      new PostgresOfferRepository(transaction).withdrawApplication(organizationId, application.id, candidate, at));
    assert.equal(repeated, 'already_withdrawn');
    const selection = await withOrganization(app, { organizationId }, async (transaction) =>
      new PostgresOfferRepository(transaction).recordSelection(organizationId, application.id, 'selected', recruiter as never, at));
    assert.equal(selection, 'already_decided');
    const persisted = await withOrganization(owner, { organizationId }, async (_transaction, client) =>
      client.query<{ application_count: string; withdrawal_count: string }>(`SELECT
        (SELECT count(*) FROM recruiting.candidate_applications WHERE organization_id=$1 AND id=$2) AS application_count,
        (SELECT count(*) FROM recruiting.candidate_application_withdrawals WHERE organization_id=$1 AND application_id=$2) AS withdrawal_count`, [organizationId, application.id]));
    assert.deepEqual(persisted.rows, [{ application_count: '1', withdrawal_count: '1' }]);
  } finally {
    await withOrganization(owner, { organizationId }, async (_transaction, client) => {
      await client.query('DELETE FROM organization.workspaces WHERE organization_id=$1', [organizationId]);
    });
    await Promise.all([owner.close(), app.close()]);
  }
});

test('a candidate cannot apply at exactly the vacancy closing time', async () => {
  await migrateModule(ownerUrl!, 'organization', organizationMigrations);
  await migrateModule(ownerUrl!, 'recruiting', recruitingMigrations);
  const owner = createDatabase(ownerUrl!);
  const app = createDatabase(appUrl!);
  const organizationId = randomUUID() as ExecutionContext['organizationId'];
  const recruiter = randomUUID();
  const requisitionId = randomUUID();
  const vacancyId = randomUUID();
  const closesAt = new Date('2026-01-02T00:00:00.000Z');
  const publishedAt = new Date(closesAt.getTime() - 60_000);
  try {
    await withOrganization(owner, { organizationId }, async (_transaction, client) => {
      await client.query(
        'INSERT INTO organization.workspaces (organization_id,name,primary_operating_jurisdiction,created_by_principal_id) VALUES ($1,$2,$3,$4)',
        [organizationId, 'Closing-time integration', 'United States', recruiter],
      );
      await client.query(`INSERT INTO recruiting.requisitions (organization_id,id,role_title,approved_budget_reference,location,hiring_manager_id,status,opened_at,opened_by_principal_id)
        VALUES ($1,$2,'Engineer','budget','Remote',$3,'sourcing',$4,$3)`, [organizationId, requisitionId, recruiter, publishedAt]);
      await client.query(`INSERT INTO recruiting.vacancies (organization_id,id,requisition_id,essential_criteria,application_steps,application_route,access_needs_contact,published_at,closes_at)
        VALUES ($1,$2,$3,'["Experience"]','["Apply"]','https://example.test','access@example.test',$4,$5)`, [organizationId, vacancyId, requisitionId, publishedAt, closesAt]);
    });

    const submitted = await withOrganization(app, { organizationId }, async (transaction) =>
      new PostgresOfferRepository(transaction).submitApplication(
        organizationId, vacancyId, randomUUID() as ExecutionContext['principal']['id'], 'candidate@example.test', closesAt,
      ));
    assert.equal(submitted, 'closed');

    const application = await withOrganization(owner, { organizationId }, async (_transaction, client) =>
      client.query<{ exists: boolean }>(
        'SELECT EXISTS (SELECT 1 FROM recruiting.candidate_applications WHERE organization_id=$1 AND vacancy_id=$2) AS exists',
        [organizationId, vacancyId],
      ),
    );
    assert.equal(application.rows[0]?.exists, false);
  } finally {
    await withOrganization(owner, { organizationId }, async (_transaction, client) => {
      await client.query('DELETE FROM organization.workspaces WHERE organization_id=$1', [organizationId]);
    });
    await Promise.all([owner.close(), app.close()]);
  }
});
