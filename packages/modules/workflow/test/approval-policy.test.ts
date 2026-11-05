import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import { resolveApprovalRule } from '../src/application/approval-policy.ts';
import type { ApprovalRule } from '../src/contracts.js';

const groupId = '00000000-0000-4000-8000-000000000001';
const otherGroupId = '00000000-0000-4000-8000-000000000002';
const yes = '00000000-0000-4000-8000-000000000003';
const no = '00000000-0000-4000-8000-000000000004';
const pending = '00000000-0000-4000-8000-000000000005';

test('nested oneOf approval resolves immediately without waiting for remaining assignments', () => {
  const rule: ApprovalRule = { allOf: [{ oneOf: [{ groupId, mode: 'oneOf' }, { groupId: otherGroupId, mode: 'oneOf' }] }] };
  assert.deepEqual(resolveApprovalRule(rule, new Map([[groupId, [{ principalId: yes, decision: 'approved', reason: null }, { principalId: pending, decision: null, reason: null }]]])), {
    status: 'approved', reasons: [], actionablePrincipalIds: [],
  });
});

test('a oneOf approval returns the approving reason and closes its pending sibling', () => {
  const rule: ApprovalRule = { oneOf: [{ groupId, mode: 'oneOf' }] };
  assert.deepEqual(resolveApprovalRule(rule, new Map([[groupId, [
    { principalId: yes, decision: 'approved', reason: 'The supporting record confirms the value.' },
    { principalId: pending, decision: null, reason: null },
  ]]])), {
    status: 'approved',
    reasons: ['The supporting record confirms the value.'],
    actionablePrincipalIds: [],
  });
});

test('a oneOf rejection stays pending while any member remains undecided', () => {
  const rule: ApprovalRule = { oneOf: [{ groupId, mode: 'oneOf' }] };
  assert.deepEqual(resolveApprovalRule(rule, new Map([[groupId, [
    { principalId: yes, decision: 'rejected', reason: 'Evidence was incomplete.' },
    { principalId: no, decision: 'rejected', reason: 'The record was outdated.' },
    { principalId: pending, decision: null, reason: null },
  ]]])), {
    status: 'pending', reasons: [], actionablePrincipalIds: [pending],
  });
});

test('a failed oneOf returns every rejection reason after all members decide', () => {
  const rule: ApprovalRule = { oneOf: [{ groupId, mode: 'oneOf' }] };
  assert.deepEqual(resolveApprovalRule(rule, new Map([[groupId, [
    { principalId: yes, decision: 'rejected', reason: 'Evidence was incomplete.' },
    { principalId: no, decision: 'rejected', reason: 'The record was outdated.' },
  ]]])), {
    status: 'rejected', reasons: ['Evidence was incomplete.', 'The record was outdated.'], actionablePrincipalIds: [],
  });
});

test('allOf rejection finalizes immediately and reports only actual rejection reasons', () => {
  const rule: ApprovalRule = { allOf: [{ groupId, mode: 'allOf' }] };
  assert.deepEqual(resolveApprovalRule(rule, new Map([[groupId, [
    { principalId: yes, decision: 'approved', reason: null },
    { principalId: no, decision: 'rejected', reason: 'Not supported.' },
    { principalId: pending, decision: null, reason: null },
  ]]])), {
    status: 'rejected', reasons: ['Not supported.'], actionablePrincipalIds: [],
  });
});
