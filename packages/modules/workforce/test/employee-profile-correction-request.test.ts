import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import type { ExecutionContext, OrganizationId, PrincipalId } from '@wyatt/kernel';
import type { EmployeeProfile } from '../src/index.js';
import {
  listPendingEmployeeProfileCorrectionRequests,
  submitEmployeeProfileCorrectionRequest,
  type EmployeeProfileCorrectionRequestRepository,
} from '../src/application/employee-profile-correction-request.js';
import { CORRECT_EMPLOYEE_PROFILE_PERMISSION } from '../src/application/employee-correction.js';
import type { EmployeeOwnProfileReader } from '../src/application/get-own-employee-profile.js';

const organizationId = '11111111-1111-4111-8111-111111111112' as OrganizationId;
const employeePrincipalId = 'wyatt-employee-728' as PrincipalId;
const now = new Date('2026-03-01T09:30:00.000Z');
const profile: EmployeeProfile = {
  id: '11111111-1111-4111-8111-111111111113',
  organizationId,
  personId: 'person-internal-104',
  role: 'People Operations Manager',
  managerId: 'manager-internal-209',
  workLocation: 'Toronto, Ontario',
  engagementCategory: 'employee',
  occupation: 'Human Resources Specialist',
  jobTitle: 'Workforce Operations Lead',
};
const context: ExecutionContext = {
  organizationId,
  principal: { id: employeePrincipalId, kind: 'user', permissions: [] },
  now,
};

test('a linked employee can request a profile correction and see it awaiting a decision', async () => {
  let submitted: Parameters<EmployeeProfileCorrectionRequestRepository['submitRequest']> | undefined;
  const reader: EmployeeOwnProfileReader = {
    async getOwn(requestOrganizationId, requestPrincipalId, asOf) {
      assert.equal(requestOrganizationId, organizationId);
      assert.equal(requestPrincipalId, employeePrincipalId);
      assert.equal(asOf, now);
      return profile;
    },
  };
  const repository: EmployeeProfileCorrectionRequestRepository = {
    async submitRequest(...input) {
      submitted = input;
      return {
        id: 'request-11111111-1111-4111-8111-111111111114',
        organizationId,
        profileId: profile.id,
        employeePrincipalId,
        field: 'occupation',
        proposedValue: 'Human Resources Consultant',
        status: 'pending',
        submittedAt: now,
      };
    },
    async listPendingRequests() {
      return [];
    },
  };
  const result = await submitEmployeeProfileCorrectionRequest(context, {
    field: 'occupation',
    proposedValue: 'Human Resources Consultant',
  }, reader, repository);

  assert.deepEqual(result, {
    ok: true,
    value: {
      requestId: 'request-11111111-1111-4111-8111-111111111114',
      field: 'occupation',
      proposedValue: 'Human Resources Consultant',
      status: 'pending',
    },
  });
  assert.deepEqual(submitted, [organizationId, profile, employeePrincipalId, {
    field: 'occupation',
    proposedValue: 'Human Resources Consultant',
  }, now]);
  assert.equal(profile.occupation, 'Human Resources Specialist');
});

test('a client principal cannot submit a correction request as an employee', async () => {
  let profileLookupAttempted = false;
  let requestInsertAttempted = false;
  const clientContext: ExecutionContext = {
    ...context,
    principal: { ...context.principal, kind: 'client' },
  };
  const result = await submitEmployeeProfileCorrectionRequest(clientContext, {
    field: 'occupation',
    proposedValue: 'Human Resources Consultant',
  }, {
    async getOwn() {
      profileLookupAttempted = true;
      return profile;
    },
  }, {
    async submitRequest() {
      requestInsertAttempted = true;
      throw new Error('A client principal reached correction-request persistence');
    },
    async listPendingRequests() {
      return [];
    },
  });

  assert.deepEqual(result, { ok: false, error: { code: 'forbidden' } });
  assert.equal(profileLookupAttempted, false);
  assert.equal(requestInsertAttempted, false);
});

test('an employee without a linked profile cannot submit a correction request', async () => {
  let requestInsertAttempted = false;
  const result = await submitEmployeeProfileCorrectionRequest(context, {
    field: 'occupation',
    proposedValue: 'Human Resources Consultant',
  }, {
    async getOwn() {
      return undefined;
    },
  }, {
    async submitRequest() {
      requestInsertAttempted = true;
      throw new Error('An unlinked employee reached correction-request persistence');
    },
    async listPendingRequests() {
      return [];
    },
  });

  assert.deepEqual(result, { ok: false, error: { code: 'not_found' } });
  assert.equal(requestInsertAttempted, false);
});

test('a person without correction authority cannot review employee requests', async () => {
  let reviewAttempted = false;
  const result = await listPendingEmployeeProfileCorrectionRequests(context, 'profile-a', {
    async submitRequest() {
      throw new Error('The review query cannot create requests');
    },
    async listPendingRequests() {
      reviewAttempted = true;
      return [];
    },
  });

  assert.deepEqual(result, { ok: false, error: { code: 'forbidden' } });
  assert.equal(reviewAttempted, false);
});

test('an authorized record owner can review a pending employee correction request', async () => {
  const reviewerContext: ExecutionContext = {
    ...context,
    principal: {
      ...context.principal,
      permissions: [CORRECT_EMPLOYEE_PROFILE_PERMISSION],
    },
  };
  const result = await listPendingEmployeeProfileCorrectionRequests(reviewerContext, profile.id, {
    async submitRequest() {
      throw new Error('The review query cannot create requests');
    },
    async listPendingRequests(organizationId, profileId) {
      assert.equal(organizationId, context.organizationId);
      assert.equal(profileId, profile.id);
      return [{
        requestId: 'request-a',
        profileId,
        field: 'occupation',
        proposedValue: 'Human Resources Consultant',
        status: 'pending',
        submittedAt: now,
      }];
    },
  });

  assert.deepEqual(result, {
    ok: true,
    value: [{
      requestId: 'request-a',
      profileId: profile.id,
      field: 'occupation',
      proposedValue: 'Human Resources Consultant',
      status: 'pending',
      submittedAt: now,
    }],
  });
});
