import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import type { ExecutionContext, OrganizationId, PrincipalId } from '@wyatt/kernel';
import { READ_EMPLOYEE_I9_REVIEW_PERMISSION, RECORD_EMPLOYEE_I9_REVIEW_PERMISSION } from '../src/contracts.js';
import type { EmployeeI9ReviewRecord, EmployeeI9ReviewRepository } from '../src/application/ports.js';
import { recordFormI9Review } from '../src/application/form-i9-review.js';
import { calculateSection2Deadline, getFormI9Review } from '../src/application/form-i9-review.js';

const readPermission = READ_EMPLOYEE_I9_REVIEW_PERMISSION;
const recordPermission = RECORD_EMPLOYEE_I9_REVIEW_PERMISSION;
const employeeProfileId = '11111111-1111-4111-8111-111111111111';

function createContext(permissions: readonly string[] = [readPermission]): ExecutionContext {
  return {
    organizationId: '11111111-1111-4111-8111-111111111112' as OrganizationId,
    principal: { id: 'administrator-a' as PrincipalId, kind: 'user', permissions },
    now: new Date('2026-02-02T12:00:00.000Z'),
  };
}

function reviewRecord(overrides: Partial<EmployeeI9ReviewRecord> = {}): EmployeeI9ReviewRecord {
  return {
    organizationId: '11111111-1111-4111-8111-111111111112' as OrganizationId,
    employeeProfileId,
    formI9Applies: true,
    firstWorkDate: '2026-02-02',
    expectedLastWorkDate: '2026-02-06',
    section2Status: 'pending',
    section2CompletedAt: null,
    recordedByPrincipalId: 'administrator-a' as PrincipalId,
    recordedAt: new Date('2026-02-02T12:00:00.000Z'),
    ...overrides,
  };
}

function createRepository(initialRecord?: EmployeeI9ReviewRecord): EmployeeI9ReviewRepository & {
  readonly records: Map<string, EmployeeI9ReviewRecord>;
} {
  const records = new Map<string, EmployeeI9ReviewRecord>();
  if (initialRecord) records.set(initialRecord.employeeProfileId, initialRecord);
  return {
    records,
    async save(record) {
      records.set(record.employeeProfileId, record);
      return record;
    },
    async get(_organizationId, id) {
      return records.get(id);
    },
  };
}


test('an employer identifies the Section 2 deadline as the third business day after a five-day engagement starts', () => {
  assert.equal(calculateSection2Deadline('2026-02-02', '2026-02-06'), '2026-02-05');
});

test('an engagement expected to last fewer than three business days has a first-day Section 2 deadline', () => {
  assert.equal(calculateSection2Deadline('2026-02-02', '2026-02-03'), '2026-02-02');
});

test('the Section 2 deadline skips weekends and U.S. federal holidays', () => {
  assert.equal(calculateSection2Deadline('2026-02-13', '2026-02-20'), '2026-02-19');
});

test('a missing expected last work date remains an unresolved review step instead of receiving an assumed deadline', async () => {
  const context = createContext();
  const result = await getFormI9Review(
    context,
    { employeeProfileId },
    createRepository(reviewRecord({ expectedLastWorkDate: null })),
  );

  assert.deepEqual(result, {
    ok: true,
    value: { status: 'unresolved', employeeProfileId, missing: ['expectedLastWorkDate'] },
  });
});

test('a principal without Form I-9 review permission cannot see an employee deadline', async () => {
  let repositoryRead = false;
  const result = await getFormI9Review(
    createContext([]),
    { employeeProfileId },
    {
      async get() {
        repositoryRead = true;
        return reviewRecord();
      },
      async save(record: EmployeeI9ReviewRecord) {
        return record;
      },
    },
  );

  assert.deepEqual(result, { ok: false, error: { code: 'forbidden' } });
  assert.equal(repositoryRead, false);
});
test('an authorized administrator records the employee’s supplied Form I-9 applicability, dates, and review status', async () => {
  const context = createContext([recordPermission]);
  const repository = createRepository();
  const input = {
    employeeProfileId,
    formI9Applies: true,
    firstWorkDate: '2026-02-02',
    expectedLastWorkDate: '2026-02-06',
    section2Status: 'pending',
    section2CompletedAt: null,
  };

  const result = await recordFormI9Review(context, input, repository);

  assert.deepEqual(result, { ok: true, value: { employeeProfileId } });
  assert.deepEqual(repository.records.get(employeeProfileId), {
    organizationId: context.organizationId,
    ...input,
    recordedByPrincipalId: context.principal.id,
    recordedAt: context.now,
  });
});

test('a principal without Form I-9 record permission cannot change an employee review', async () => {
  let repositoryWrite = false;
  const result = await recordFormI9Review(
    createContext([]),
    {
      employeeProfileId,
      formI9Applies: true,
      firstWorkDate: '2026-02-02',
      expectedLastWorkDate: '2026-02-06',
      section2Status: 'pending',
      section2CompletedAt: null,
    },
    {
      async save(record) {
        repositoryWrite = true;
        return record;
      },
      async get() {
        return undefined;
      },
    },
  );

  assert.deepEqual(result, { ok: false, error: { code: 'forbidden' } });
  assert.equal(repositoryWrite, false);
});
