import { err, ok, type ExecutionContext, type Result } from '@wyatt/kernel';
import {
  READ_EMPLOYEE_I9_REVIEW_PERMISSION,
  RECORD_EMPLOYEE_I9_REVIEW_PERMISSION,
} from '../contracts.ts';
import type {
  EmployeeI9ReviewStatus,
  GetEmployeeI9ReviewInput,
  RecordEmployeeI9ReviewInput,
  RecordEmployeeI9ReviewOutput,
} from '../contracts.ts';
import { calculateSection2Deadline, isValidDateOnly } from '../domain/policies/us/form-i9-section-2-deadline.ts';
import type { EmployeeI9ReviewRecord, EmployeeI9ReviewRepository } from './ports.ts';

export { calculateSection2Deadline };

const EMPLOYEE_PROFILE_ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export async function recordFormI9Review(
  context: ExecutionContext,
  input: unknown,
  repository: EmployeeI9ReviewRepository,
): Promise<Result<RecordEmployeeI9ReviewOutput>> {
  if (context.principal.kind !== 'user' || !context.principal.permissions.includes(RECORD_EMPLOYEE_I9_REVIEW_PERMISSION)) {
    return err({ code: 'forbidden' });
  }

  const normalized = normalizeRecordInput(input);
  if (!normalized.ok) return normalized;

  const record: EmployeeI9ReviewRecord = {
    organizationId: context.organizationId,
    ...normalized.value,
    recordedByPrincipalId: context.principal.id,
    recordedAt: context.now,
  };
  const saved = await repository.save(record);
  return ok({ employeeProfileId: saved.employeeProfileId });
}

export async function getFormI9Review(
  context: ExecutionContext,
  input: unknown,
  repository: EmployeeI9ReviewRepository,
): Promise<Result<EmployeeI9ReviewStatus>> {
  if (context.principal.kind !== 'user' || !context.principal.permissions.includes(READ_EMPLOYEE_I9_REVIEW_PERMISSION)) {
    return err({ code: 'forbidden' });
  }

  const employeeProfileId = normalizeGetInput(input);
  if (!employeeProfileId) return err({ code: 'invalid_input' });

  const record = await repository.get(context.organizationId, employeeProfileId);
  if (!record) return ok({ status: 'unresolved', employeeProfileId, missing: ['employeeI9Review'] });
  return ok(resolveReviewStatus(record));
}

function normalizeRecordInput(input: unknown): Result<RecordEmployeeI9ReviewInput> {
  if (typeof input !== 'object' || input === null || Array.isArray(input)) return err({ code: 'invalid_input' });
  const candidate = input as Record<string, unknown>;
  const keys = Object.keys(candidate).sort();
  const expectedKeys = ['employeeProfileId', 'expectedLastWorkDate', 'firstWorkDate', 'formI9Applies', 'section2CompletedAt', 'section2Status'].sort();
  if (keys.length !== expectedKeys.length || keys.some((key, index) => key !== expectedKeys[index])) return err({ code: 'invalid_input' });

  if (typeof candidate.employeeProfileId !== 'string' || !EMPLOYEE_PROFILE_ID.test(candidate.employeeProfileId)) return err({ code: 'invalid_input' });
  if (candidate.formI9Applies !== null && typeof candidate.formI9Applies !== 'boolean') return err({ code: 'invalid_input' });
  if (!isOptionalDate(candidate.firstWorkDate) || !isOptionalDate(candidate.expectedLastWorkDate) || !isOptionalDate(candidate.section2CompletedAt)) {
    return err({ code: 'invalid_input' });
  }
  if (candidate.firstWorkDate && candidate.expectedLastWorkDate && candidate.expectedLastWorkDate < candidate.firstWorkDate) return err({ code: 'invalid_input' });
  if (candidate.section2Status !== 'pending' && candidate.section2Status !== 'complete' && candidate.section2Status !== 'unknown') return err({ code: 'invalid_input' });
  if ((candidate.section2Status === 'complete') !== (candidate.section2CompletedAt !== null)) return err({ code: 'invalid_input' });

  return ok({
    employeeProfileId: candidate.employeeProfileId,
    formI9Applies: candidate.formI9Applies,
    firstWorkDate: candidate.firstWorkDate,
    expectedLastWorkDate: candidate.expectedLastWorkDate,
    section2Status: candidate.section2Status,
    section2CompletedAt: candidate.section2CompletedAt,
  });
}

function normalizeGetInput(input: unknown): string | undefined {
  if (typeof input !== 'object' || input === null || Array.isArray(input)) return undefined;
  const candidate = input as Record<string, unknown>;
  if (Object.keys(candidate).length !== 1 || typeof candidate.employeeProfileId !== 'string' || !EMPLOYEE_PROFILE_ID.test(candidate.employeeProfileId)) return undefined;
  return candidate.employeeProfileId;
}

function isOptionalDate(value: unknown): value is string | null {
  return value === null || (typeof value === 'string' && isValidDateOnly(value));
}

function resolveReviewStatus(record: EmployeeI9ReviewRecord): EmployeeI9ReviewStatus {
  if (record.formI9Applies === false) return { status: 'not_applicable', employeeProfileId: record.employeeProfileId };

  const missing: string[] = [];
  if (record.formI9Applies === null) missing.push('formI9Applies');
  if (record.section2Status === 'unknown') missing.push('section2Status');
  if (record.section2Status === 'complete' && record.section2CompletedAt === null) missing.push('section2CompletedAt');
  if (missing.length > 0) return { status: 'unresolved', employeeProfileId: record.employeeProfileId, missing };

  if (record.section2Status === 'complete') {
    return { status: 'complete', employeeProfileId: record.employeeProfileId, completedAt: record.section2CompletedAt! };
  }

  if (record.firstWorkDate === null) missing.push('firstWorkDate');
  if (record.expectedLastWorkDate === null) missing.push('expectedLastWorkDate');
  if (missing.length > 0) return { status: 'unresolved', employeeProfileId: record.employeeProfileId, missing };

  return {
    status: 'pending',
    employeeProfileId: record.employeeProfileId,
    section2Deadline: calculateSection2Deadline(record.firstWorkDate!, record.expectedLastWorkDate!),
  };
}
