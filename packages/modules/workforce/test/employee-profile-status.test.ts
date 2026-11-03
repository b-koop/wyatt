import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import { decideEmployeeProfileStatusChange } from '../src/domain/employee-profile-status.js';

test('an approved active worker relationship can be recorded as ended on the supplied effective date', () => {
  const result = decideEmployeeProfileStatusChange('active', 'ended', '2026-02-01');

  assert.deepEqual(result, {
    ok: true,
    value: {
      previousStatus: 'active',
      status: 'ended',
      effectiveDate: '2026-02-01',
    },
  });
});
