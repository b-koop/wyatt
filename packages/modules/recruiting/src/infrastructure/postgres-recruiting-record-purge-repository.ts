import { randomUUID } from 'node:crypto';
import { sql } from 'drizzle-orm';
import type { DatabaseTransaction } from '@wyatt/db';
import type { OrganizationId } from '@wyatt/kernel';
import type {
  RecruitingLegalHold,
  RecruitingLegalHoldRepository,
  RecruitingRecordPurgeRepository,
  RecruitingRecordPurgeResult,
  RecruitingRecordType,
} from '../application/purge-recruiting-record.ts';


export class PostgresRecruitingRecordPurgeRepository implements RecruitingLegalHoldRepository, RecruitingRecordPurgeRepository {
  constructor(private readonly transaction: DatabaseTransaction) {}

  async lockRecord(organizationId: OrganizationId, recordType: RecruitingRecordType, recordId: string): Promise<boolean> {
    const result = await this.transaction.execute(sql`
      SELECT recruiting.lock_record_for_legal_hold(
        ${organizationId}::uuid, ${recordType}, ${recordId}::uuid
      ) AS locked
    `);
    return result.rows[0]?.locked === true;
  }

  async createHold(
    organizationId: OrganizationId,
    claimId: string,
    recordType: RecruitingRecordType,
    recordId: string,
    createdBy: string,
    createdAt: Date,
  ): Promise<RecruitingLegalHold> {
    const holdId = randomUUID();
    const inserted = await this.transaction.execute(sql`
      INSERT INTO recruiting.legal_holds (
        organization_id, id, claim_id, record_type, record_id, created_by_principal_id, created_at
      ) VALUES (
        ${organizationId}::uuid, ${holdId}::uuid, ${claimId}::uuid, ${recordType}, ${recordId}::uuid, ${createdBy}, ${createdAt}
      )
      ON CONFLICT (organization_id, claim_id, record_type, record_id) WHERE released_at IS NULL
      DO NOTHING
      RETURNING id, claim_id, record_type, record_id, created_at, released_at
    `);
    let row = inserted.rows[0];
    if (!row) {
      const existing = await this.transaction.execute(sql`
        SELECT id, claim_id, record_type, record_id, created_at, released_at
        FROM recruiting.legal_holds
        WHERE organization_id = ${organizationId}::uuid AND claim_id = ${claimId}::uuid
          AND record_type = ${recordType} AND record_id = ${recordId}::uuid AND released_at IS NULL
      `);
      row = existing.rows[0];
    }
    if (!row) throw new Error('Created recruiting legal hold was not returned by PostgreSQL');
    return toLegalHold(row);
  }

  async releaseHold(
    organizationId: OrganizationId,
    holdId: string,
    releasedBy: string,
    releasedAt: Date,
  ): Promise<RecruitingLegalHold | undefined> {
    const result = await this.transaction.execute(sql`
      UPDATE recruiting.legal_holds
      SET released_by_principal_id = ${releasedBy}, released_at = ${releasedAt}
      WHERE organization_id = ${organizationId}::uuid AND id = ${holdId}::uuid AND released_at IS NULL
      RETURNING id, claim_id, record_type, record_id, created_at, released_at
    `);
    const row = result.rows[0];
    return row ? toLegalHold(row) : undefined;
  }

  async hasActiveLegalHold(organizationId: OrganizationId, recordType: RecruitingRecordType, recordId: string): Promise<boolean> {
    const result = await this.transaction.execute(sql`
      SELECT EXISTS (
        SELECT 1 FROM recruiting.legal_holds
        WHERE organization_id = ${organizationId}::uuid AND record_type = ${recordType}
          AND record_id = ${recordId}::uuid AND released_at IS NULL
      ) AS held
    `);
    return result.rows[0]?.held === true;
  }

  async purgeRecord(
    organizationId: OrganizationId,
    recordType: RecruitingRecordType,
    recordId: string,
    jobId: string,
  ): Promise<RecruitingRecordPurgeResult> {
    const result = await this.transaction.execute(sql`
      SELECT recruiting.purge_record(${organizationId}::uuid, ${recordType}, ${recordId}::uuid, ${jobId}::uuid) AS result
    `);
    const outcome = result.rows[0]?.result;
    if (outcome !== 'preserved' && outcome !== 'purged' && outcome !== 'not_found') {
      throw new Error('Recruiting retention purge returned an unknown result');
    }
    return outcome;
  }
}

function toLegalHold(row: Record<string, unknown>): RecruitingLegalHold {
  return {
    id: String(row.id),
    claimId: String(row.claim_id),
    recordType: String(row.record_type) as RecruitingRecordType,
    recordId: String(row.record_id),
    createdAt: row.created_at instanceof Date ? row.created_at : new Date(String(row.created_at)),
    ...(row.released_at ? { releasedAt: row.released_at instanceof Date ? row.released_at : new Date(String(row.released_at)) } : {}),
  };
}
