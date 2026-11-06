import { strict as assert } from 'node:assert';
import { randomUUID } from 'node:crypto';
import { test } from 'node:test';
import { createDatabase, withOrganization } from '@wyatt/db';
import type { ExecutionContext } from '@wyatt/kernel';
import { migrateModule } from '@wyatt/db/migrate';
import { organizationMigrations } from '@wyatt/organization/migrations';
import { recruitingMigrations } from '../src/migrations.js';
import { createWyattApplication, purgeRecruitingRecordFromRetentionWorker, RECRUITING_RETENTION_PURGE_JOB_NAME } from '@wyatt/service';
import type { RecruitingRecordType } from '../src/index.js';

const ownerUrl = process.env.DATABASE_OWNER_URL;
const appUrl = process.env.DATABASE_APP_URL;
if (!ownerUrl || !appUrl) throw new Error('DATABASE_OWNER_URL and DATABASE_APP_URL are required for recruiting legal-hold integration tests');

const tableForRecord: Readonly<Record<RecruitingRecordType, { readonly table: string; readonly idColumn: string }>> = {
  requisition: { table: 'requisitions', idColumn: 'id' },
  vacancy: { table: 'vacancies', idColumn: 'id' },
  shortlist_decision: { table: 'shortlist_decisions', idColumn: 'id' },
  assessment_decision: { table: 'assessment_decisions', idColumn: 'id' },
  accommodation_request: { table: 'accommodation_requests', idColumn: 'id' },
  accommodation_assignment: { table: 'accommodation_assignments', idColumn: 'application_id' },
  candidate_application: { table: 'candidate_applications', idColumn: 'id' },
  selection_decision: { table: 'selection_decisions', idColumn: 'id' },
  offer_terms: { table: 'offer_terms', idColumn: 'id' },
  offer: { table: 'offers', idColumn: 'id' },
};

test('active legal holds preserve every recruiting record until an authorized release', async () => {
  await migrateModule(ownerUrl, 'organization', organizationMigrations);
  await migrateModule(ownerUrl, 'recruiting', recruitingMigrations);
  const owner = createDatabase(ownerUrl);
  const app = createDatabase(appUrl);
  const organizationId = randomUUID() as ExecutionContext['organizationId'];
  const claimId = randomUUID();
  const principalId = randomUUID() as ExecutionContext['principal']['id'];
  const requisitionId = randomUUID();
  const vacancyId = randomUUID();
  const shortlistId = randomUUID();
  const assessmentId = randomUUID();
  const accommodationRequestId = randomUUID();
  const accommodationApplicationId = randomUUID();
  const candidateApplicationId = randomUUID();
  const selectionDecisionId = randomUUID();
  const offerTermsId = randomUUID();
  const offerId = randomUUID();
  const candidatePrincipalId = randomUUID();
  const coordinatorPrincipalId = randomUUID();
  const context = { organizationId } satisfies Pick<ExecutionContext, 'organizationId'>;
  const administrator: ExecutionContext = {
    organizationId,
    principal: { id: principalId, kind: 'user', permissions: ['recruiting.legal-hold.manage'] },
    now: new Date('2026-01-08T00:00:00.000Z'),
  };
  const retentionWorker: ExecutionContext = {
    organizationId,
    principal: { id: 'retention-worker' as ExecutionContext['principal']['id'], kind: 'client', permissions: [] },
    now: new Date('2026-01-08T00:00:00.000Z'),
  };
  const records: ReadonlyArray<{ readonly recordType: RecruitingRecordType; readonly recordId: string }> = [
    { recordType: 'requisition', recordId: requisitionId },
    { recordType: 'vacancy', recordId: vacancyId },
    { recordType: 'shortlist_decision', recordId: shortlistId },
    { recordType: 'assessment_decision', recordId: assessmentId },
    { recordType: 'accommodation_request', recordId: accommodationRequestId },
    { recordType: 'accommodation_assignment', recordId: accommodationApplicationId },
    { recordType: 'candidate_application', recordId: candidateApplicationId },
    { recordType: 'selection_decision', recordId: selectionDecisionId },
    { recordType: 'offer_terms', recordId: offerTermsId },
    { recordType: 'offer', recordId: offerId },
  ];

  try {
    await withOrganization(owner, context, async (_transaction, client) => {
      await client.query(
        `INSERT INTO organization.workspaces (organization_id, name, primary_operating_jurisdiction, created_by_principal_id)
         VALUES ($1, 'Recruiting legal-hold integration', 'United States', $2)`,
        [organizationId, principalId],
      );
      await client.query(
        `INSERT INTO recruiting.requisitions
          (organization_id,id,role_title,approved_budget_reference,location,hiring_manager_id,status,opened_at,opened_by_principal_id)
         VALUES ($1,$2,'People Operations Manager','approved-budget','Denver','manager','sourcing','2026-01-01T00:00:00Z',$3)`,
        [organizationId, requisitionId, principalId],
      );
      await client.query(
        `INSERT INTO recruiting.vacancies
          (organization_id,id,requisition_id,essential_criteria,application_steps,application_route,access_needs_contact,published_at)
         VALUES ($1,$2,$3,'["Relevant experience"]','["Submit application"]','https://jobs.example.test/apply','access@example.test','2026-01-02T00:00:00Z')`,
        [organizationId, vacancyId, requisitionId],
      );
      await client.query(
        `INSERT INTO recruiting.shortlist_decisions
          (organization_id,id,vacancy_id,application_id,decision,reason,criteria,evidence,recorded_at)
         VALUES ($1,$2,$3,$4,'shortlisted','Evidence meets criteria','["Relevant experience"]','[{"criterion":"Relevant experience","evidence":"Relevant work"}]','2026-01-03T00:00:00Z')`,
        [organizationId, shortlistId, vacancyId, randomUUID()],
      );
      await client.query(
        `INSERT INTO recruiting.assessment_decisions
          (organization_id,id,vacancy_id,application_id,outcome,criteria,evidence,required_reviewer_id,recorded_at)
         VALUES ($1,$2,$3,$4,'Advance','["Relevant experience"]','[{"criterion":"Relevant experience","evidence":"Relevant work"}]','reviewer','2026-01-04T00:00:00Z')`,
        [organizationId, assessmentId, vacancyId, randomUUID()],
      );
      await client.query(
        `INSERT INTO recruiting.accommodation_assignments
          (organization_id,application_id,vacancy_id,candidate_principal_id,coordinator_principal_id,assigned_by_principal_id,assigned_at)
         VALUES ($1,$2,$3,$4,$5,$6,'2026-01-04T12:00:00Z')`,
        [organizationId, accommodationApplicationId, vacancyId, candidatePrincipalId, coordinatorPrincipalId, principalId],
      );
      await client.query(
        `INSERT INTO recruiting.accommodation_requests
          (organization_id,id,vacancy_id,application_id,requester_principal_id,coordinator_principal_id,requested_adjustment,selection_logistics,received_at)
         VALUES ($1,$2,$3,$4,$5,$6,'Accessible assessment','Provide materials in advance','2026-01-05T00:00:00Z')`,
        [organizationId, accommodationRequestId, vacancyId, accommodationApplicationId, candidatePrincipalId, coordinatorPrincipalId],
      );
      await client.query(
        `INSERT INTO recruiting.candidate_applications (organization_id,id,vacancy_id,candidate_principal_id,verified_email,applied_at)
         VALUES ($1,$2,$3,$4,'candidate@example.test','2026-01-05T00:00:00Z')`,
        [organizationId, candidateApplicationId, vacancyId, candidatePrincipalId],
      );
      await client.query(
        `INSERT INTO recruiting.selection_decisions (organization_id,id,application_id,decision,recorded_by_principal_id,recorded_at)
         VALUES ($1,$2,$3,'selected',$4,'2026-01-06T00:00:00Z')`,
        [organizationId, selectionDecisionId, candidateApplicationId, principalId],
      );
      await client.query(
        `INSERT INTO recruiting.offer_terms (organization_id,id,selection_decision_id,title,document,respond_by,created_at)
         VALUES ($1,$2,$3,'Offer','Approved offer terms','2026-02-01T00:00:00Z','2026-01-07T00:00:00Z')`,
        [organizationId, offerTermsId, selectionDecisionId],
      );
      await client.query(
        `INSERT INTO recruiting.offers (organization_id,id,offer_terms_id,token_hash,status,responded_at,sent_at)
         VALUES ($1,$2,$3,$4,'pending_response',NULL,'2026-01-07T00:00:00Z')`,
        [organizationId, offerId, offerTermsId, 'a'.repeat(64)],
      );
    });

    const wyatt = createWyattApplication({ database: app, organizationBaseDomain: 'example.test' });
    const purgeForJob = async (record: { readonly recordType: RecruitingRecordType; readonly recordId: string }): Promise<string> =>
      withOrganization(app, retentionWorker, async (transaction, client) => {
        const jobId = randomUUID();
        const payload = JSON.stringify(record);
        await client.query(
          `INSERT INTO platform.jobs (organization_id,id,name,payload,available_at,claimed_at)
           VALUES ($1,$2,$3,$4::jsonb,now(),now())`,
          [organizationId, jobId, RECRUITING_RETENTION_PURGE_JOB_NAME, payload],
        );
        await client.query(
          'INSERT INTO platform.inbox (organization_id,handler,event_id,processed_at) VALUES ($1,$2,$3,now())',
          [organizationId, RECRUITING_RETENTION_PURGE_JOB_NAME, jobId],
        );
        const result = await purgeRecruitingRecordFromRetentionWorker(
          retentionWorker,
          { ...record, jobId },
          transaction,
        );
        if (!result.ok) throw new Error(`Retention worker rejected ${record.recordType}: ${result.error.code}`);
        return result.value;
      });
    const holds: Array<{ readonly recordType: RecruitingRecordType; readonly recordId: string; readonly holdId: string }> = [];
    for (const record of records) {
      const hold = await wyatt.modules.recruiting.createLegalHold(administrator, { ...record, claimId });
      if (!hold.ok) throw new Error(`Could not create ${record.recordType} legal hold: ${hold.error.code}`);
      holds.push({ ...record, holdId: hold.value.id });
    }

    for (const record of records) {
      const { table, idColumn } = tableForRecord[record.recordType];
      await assert.rejects(withOrganization(owner, context, async (_transaction, client) => {
        await client.query(`DELETE FROM recruiting.${table} WHERE organization_id=$1 AND ${idColumn}=$2`, [organizationId, record.recordId]);
      }), `a direct database delete cannot bypass the ${record.recordType} legal hold`);
    }

    await assert.rejects(withOrganization(app, context, async (_transaction, client) => {
      await client.query('DELETE FROM recruiting.requisitions WHERE organization_id=$1 AND id=$2', [organizationId, requisitionId]);
    }), 'the application database role cannot bypass retention through direct deletion');
    await assert.rejects(withOrganization(app, context, async (_transaction, client) => {
      await client.query(
        'SELECT recruiting.purge_record($1,$2,$3,$4)',
        [organizationId, 'requisition', requisitionId, randomUUID()],
      );
    }), 'record deletion requires an actual claimed retention job');

    const requisitionHold = holds.find((hold) => hold.recordType === 'requisition');
    assert.ok(requisitionHold);
    assert.equal((await wyatt.modules.recruiting.releaseLegalHold(administrator, { holdId: requisitionHold.holdId })).ok, true);
    await assert.rejects(withOrganization(owner, context, async (_transaction, client) => {
      await client.query('DELETE FROM recruiting.requisitions WHERE organization_id=$1 AND id=$2', [organizationId, requisitionId]);
    }), 'a held child record prevents a cascading requisition delete');
    const replacementHold = await wyatt.modules.recruiting.createLegalHold(administrator, {
      claimId,
      recordType: 'requisition',
      recordId: requisitionId,
    });
    if (!replacementHold.ok) throw new Error(`Could not restore requisition preservation: ${replacementHold.error.code}`);
    holds.push({ recordType: 'requisition', recordId: requisitionId, holdId: replacementHold.value.id });

    for (const record of records) {
      const preserved = await purgeForJob(record);
      assert.equal(preserved, 'preserved', `ordinary purge preserves held ${record.recordType} records`);
    }

    for (const hold of holds.filter((item) => item.holdId !== requisitionHold.holdId)) {
      const result = await wyatt.modules.recruiting.releaseLegalHold(administrator, { holdId: hold.holdId });
      assert.equal(result.ok, true, `the authorized administrator can release ${hold.recordType}`);
    }

    const purgeOrder: readonly RecruitingRecordType[] = [
      'offer', 'offer_terms', 'selection_decision', 'candidate_application', 'accommodation_request',
      'accommodation_assignment', 'shortlist_decision', 'assessment_decision', 'vacancy', 'requisition',
    ];
    for (const recordType of purgeOrder) {
      const record = records.find((item) => item.recordType === recordType)!;
      const purged = await purgeForJob(record);
      assert.equal(purged, 'purged', `the retention worker can purge released ${recordType} records`);
    }
  } finally {
    await withOrganization(owner, context, async (_transaction, client) => {
      await client.query('DELETE FROM platform.inbox WHERE organization_id=$1', [organizationId]);
      await client.query('DELETE FROM platform.jobs WHERE organization_id=$1', [organizationId]);
      await client.query('DELETE FROM recruiting.legal_holds WHERE organization_id=$1', [organizationId]);
      await client.query('DELETE FROM organization.workspaces WHERE organization_id=$1', [organizationId]);
    });
    await Promise.all([owner.close(), app.close()]);
  }
});
