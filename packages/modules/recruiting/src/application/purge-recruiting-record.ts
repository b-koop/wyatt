import { err, ok, type ExecutionContext, type OrganizationId, type Result } from '@wyatt/kernel';

export const LEGAL_HOLD_MANAGE_PERMISSION = 'recruiting.legal-hold.manage';
export const RECRUITING_RECORD_PURGE_PERMISSION = 'recruiting.records.purge';
export const RECRUITING_RETENTION_PURGE_JOB_NAME = 'recruiting.retention.purge.v1';

export const recruitingRecordTypes = [
  'requisition',
  'vacancy',
  'shortlist_decision',
  'assessment_decision',
  'accommodation_request',
  'accommodation_assignment',
  'candidate_application',
  'selection_decision',
  'offer_terms',
  'offer',
] as const;

export type RecruitingRecordType = typeof recruitingRecordTypes[number];
export type RecruitingRecordPurgeResult = 'preserved' | 'purged' | 'not_found';

export interface RecruitingLegalHold {
  readonly id: string;
  readonly claimId: string;
  readonly recordType: RecruitingRecordType;
  readonly recordId: string;
  readonly createdAt: Date;
  readonly releasedAt?: Date;
}

export interface RecruitingRecordPurgeRepository {
  hasActiveLegalHold(organizationId: OrganizationId, recordType: RecruitingRecordType, recordId: string): Promise<boolean>;
  purgeRecord(organizationId: OrganizationId, recordType: RecruitingRecordType, recordId: string, jobId: string): Promise<RecruitingRecordPurgeResult>;
}

export interface RecruitingLegalHoldRepository {
  lockRecord(organizationId: OrganizationId, recordType: RecruitingRecordType, recordId: string): Promise<boolean>;
  createHold(organizationId: OrganizationId, claimId: string, recordType: RecruitingRecordType, recordId: string, createdBy: string, createdAt: Date): Promise<RecruitingLegalHold>;
  releaseHold(organizationId: OrganizationId, holdId: string, releasedBy: string, releasedAt: Date): Promise<RecruitingLegalHold | undefined>;
}

export async function createLegalHold(
  context: ExecutionContext,
  input: unknown,
  repository: RecruitingLegalHoldRepository,
): Promise<Result<RecruitingLegalHold>> {
  if (!hasLegalHoldAuthority(context)) return err({ code: 'forbidden' });
  if (!isCreateLegalHoldInput(input)) return err({ code: 'invalid_input' });
  if (!await repository.lockRecord(context.organizationId, input.recordType, input.recordId)) return err({ code: 'not_found' });
  return ok(await repository.createHold(
    context.organizationId,
    input.claimId,
    input.recordType,
    input.recordId,
    context.principal.id,
    context.now,
  ));
}

export async function releaseLegalHold(
  context: ExecutionContext,
  input: unknown,
  repository: RecruitingLegalHoldRepository,
): Promise<Result<RecruitingLegalHold>> {
  if (!hasLegalHoldAuthority(context)) return err({ code: 'forbidden' });
  if (!isReleaseLegalHoldInput(input)) return err({ code: 'invalid_input' });
  const released = await repository.releaseHold(context.organizationId, input.holdId, context.principal.id, context.now);
  return released ? ok(released) : err({ code: 'not_found' });
}

export async function purgeRecruitingRecord(
  context: ExecutionContext,
  input: unknown,
  repository: RecruitingRecordPurgeRepository,
): Promise<Result<RecruitingRecordPurgeResult>> {
  if (context.principal.kind !== 'client' || !context.principal.permissions.includes(RECRUITING_RECORD_PURGE_PERMISSION)) {
    return err({ code: 'forbidden' });
  }
  if (!isPurgeInput(input)) return err({ code: 'invalid_input' });
  if (await repository.hasActiveLegalHold(context.organizationId, input.recordType, input.recordId)) return ok('preserved');
  return ok(await repository.purgeRecord(context.organizationId, input.recordType, input.recordId, input.jobId));
}

function hasLegalHoldAuthority(context: ExecutionContext): boolean {
  return context.principal.kind === 'user' && context.principal.permissions.includes(LEGAL_HOLD_MANAGE_PERMISSION);
}

function isCreateLegalHoldInput(value: unknown): value is { readonly claimId: string; readonly recordType: RecruitingRecordType; readonly recordId: string } {
  return isObject(value)
    && Object.keys(value).length === 3
    && isUuid(value.claimId)
    && isRecruitingRecordType(value.recordType)
    && isUuid(value.recordId);
}

function isReleaseLegalHoldInput(value: unknown): value is { readonly holdId: string } {
  return isObject(value) && Object.keys(value).length === 1 && isUuid(value.holdId);
}

function isPurgeInput(value: unknown): value is { readonly recordType: RecruitingRecordType; readonly recordId: string; readonly jobId: string } {
  return isObject(value)
    && Object.keys(value).length === 3
    && isRecruitingRecordType(value.recordType)
    && isUuid(value.recordId)
    && isUuid(value.jobId);
}

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isRecruitingRecordType(value: unknown): value is RecruitingRecordType {
  return typeof value === 'string' && recruitingRecordTypes.includes(value as RecruitingRecordType);
}

function isUuid(value: unknown): value is string {
  return typeof value === 'string' && /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value);
}
