import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import type { ExecutionContext } from '@wyatt/kernel';
import { getOwnWorkedShiftCorrection } from '../src/application/get-own-worked-shift-correction.js';

const employeeContext: ExecutionContext = {
  organizationId: 'organization-a' as ExecutionContext['organizationId'],
  principal: {
    id: 'employee-a' as ExecutionContext['principal']['id'],
    kind: 'user',
    permissions: [],
  },
  now: new Date('2026-01-15T00:00:00.000Z'),
};

test('an employee without correction-history permission cannot view a time correction', async () => {
  let historyRead = false;
  const result = await getOwnWorkedShiftCorrection(employeeContext, {
    correctionRequestId: '00000000-0000-4000-8000-000000000001',
  }, {
    async findOwnCorrection() {
      historyRead = true;
      return undefined;
    },
  });

  assert.deepEqual(result, { ok: false, error: { code: 'forbidden' } });
  assert.equal(historyRead, false);
});
