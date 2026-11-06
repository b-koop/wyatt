import type { ClaimedWork, DatabaseTransaction, OrganizationClient } from '@wyatt/db';
import type { ExecutionContext } from '@wyatt/kernel';
import { recruitingRecordTypes } from '@wyatt/recruiting';
import type { RecruitingRecordType } from '@wyatt/recruiting';
import { purgeRecruitingRecordFromRetentionWorker, RECRUITING_RETENTION_PURGE_JOB_NAME } from '@wyatt/service';
import type { WorkHandler } from './main.js';

export const purgeRecruitingRecordForRetention: WorkHandler = async (
  work: ClaimedWork,
  context: ExecutionContext,
  transaction: DatabaseTransaction,
  _client: OrganizationClient,
): Promise<void> => {
  if (work.kind !== 'job' || work.name !== RECRUITING_RETENTION_PURGE_JOB_NAME) {
    throw new Error('Unexpected work for recruiting retention purge handler');
  }
  const result = await purgeRecruitingRecordFromRetentionWorker(
    context,
    { ...parsePayload(work.payload), jobId: work.id },
    transaction,
  );
  if (!result.ok) throw new Error(`Recruiting retention purge could not process the record (${result.error.code})`);
};

function parsePayload(value: unknown): { readonly recordType: RecruitingRecordType; readonly recordId: string } {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    throw new Error('Recruiting retention purge job payload must be an object');
  }
  const payload = value as Record<string, unknown>;
  if (
    Object.keys(payload).length !== 2
    || typeof payload.recordType !== 'string'
    || !recruitingRecordTypes.includes(payload.recordType as RecruitingRecordType)
    || typeof payload.recordId !== 'string'
    || !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(payload.recordId)
  ) {
    throw new Error('Recruiting retention purge job payload is invalid');
  }
  return { recordType: payload.recordType as RecruitingRecordType, recordId: payload.recordId };
}
