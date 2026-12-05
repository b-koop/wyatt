import { randomUUID } from 'node:crypto';
import { sql } from 'drizzle-orm';
import type { DatabaseTransaction } from '@wyatt/db';
import type { OrganizationId, PrincipalId } from '@wyatt/kernel';
import { BUSINESS_REQUEST_APPROVAL_ACTION, type ApprovalRule } from '../contracts.ts';
import { parseApprovalRule, resolveApprovalRule, type ApprovalVote } from '../application/approval-policy.ts';
import type { PolicyApprovalAssignment, PolicyApprovalRequestRepository } from '../application/approval-policy-request.ts';

interface StoredAssignment extends PolicyApprovalAssignment {
  readonly groupId: string;
  readonly mode: 'allOf' | 'oneOf';
}

export class PostgresPolicyApprovalRequestRepository implements PolicyApprovalRequestRepository {
  constructor(private readonly transaction: DatabaseTransaction) {}

  async createForPolicy(organizationId: OrganizationId, action: string, subjectId: string, requesterId: string, requestedAt: Date): Promise<readonly PolicyApprovalAssignment[] | undefined> {
    if (action === BUSINESS_REQUEST_APPROVAL_ACTION) {
      const subject = await this.transaction.execute(sql`
        SELECT id FROM workflow.business_requests
        WHERE organization_id = ${organizationId}::uuid AND id = ${subjectId}::uuid AND requester_principal_id = ${requesterId}
      `);
      if (!subject.rows.length) return undefined;
    }
    const policyResult = await this.transaction.execute(sql`
      SELECT expression FROM workflow.approval_policies WHERE organization_id = ${organizationId}::uuid AND action = ${action}
    `);
    const policyRow = policyResult.rows[0];
    if (!policyRow) return undefined;
    const expression = parseApprovalRule(policyRow.expression);
    const requestId = randomUUID();
    const inserted = await this.transaction.execute(sql`
      INSERT INTO workflow.approval_policy_requests (organization_id, id, action, subject_id, requested_by_principal_id, requested_at, expression)
      VALUES (${organizationId}::uuid, ${requestId}::uuid, ${action}, ${subjectId}::uuid, ${requesterId}::uuid, ${requestedAt}, ${JSON.stringify(expression)}::jsonb)
      ON CONFLICT (organization_id, action, subject_id) DO NOTHING
      RETURNING id
    `);
    const actualId = inserted.rows[0] ? requestId : await this.findRequestId(organizationId, action, subjectId);
    if (!actualId) return undefined;
    if (inserted.rows[0]) {
      for (const leaf of flattenRule(expression)) {
        const members = await this.transaction.execute(sql`
          SELECT approver_principal_ids FROM workflow.approval_groups
          WHERE organization_id = ${organizationId}::uuid AND id = ${leaf.groupId}::uuid
        `);
        const approvers = members.rows[0]?.approver_principal_ids as string[] | undefined;
        if (!approvers?.length) return undefined;
        await this.transaction.execute(sql`
          INSERT INTO workflow.approval_policy_assignments (organization_id, request_id, group_id, approver_principal_id, mode)
          SELECT ${organizationId}::uuid, ${actualId}::uuid, ${leaf.groupId}::uuid, member::uuid, ${leaf.mode}
          FROM unnest(ARRAY[${sql.join(approvers.map((id) => sql`${id}::uuid`), sql`, `)}]::uuid[]) AS member
          ON CONFLICT (organization_id, request_id, group_id, approver_principal_id) DO NOTHING
        `);
      }
    }
    return this.listForSubject(organizationId, action, subjectId);
  }

  async listForSubject(organizationId: OrganizationId, action: string, subjectId: string): Promise<readonly PolicyApprovalAssignment[]> {
    const result = await this.transaction.execute(sql`
      SELECT r.id AS request_id, r.action, r.subject_id, r.decision AS request_decision, r.reasons,
        r.requested_at, r.decided_at AS request_decided_at, a.approver_principal_id, a.decision,
        a.reason, a.actionable, a.group_id, a.mode, a.decided_at AS assignment_decided_at
      FROM workflow.approval_policy_requests r
      JOIN workflow.approval_policy_assignments a ON a.organization_id = r.organization_id AND a.request_id = r.id
      WHERE r.organization_id = ${organizationId}::uuid AND r.action = ${action} AND r.subject_id = ${subjectId}::uuid
      ORDER BY a.group_id, a.approver_principal_id
    `);
    return result.rows.map((row) => toAssignment(row));
  }

  async findRequester(organizationId: OrganizationId, requestId: string): Promise<string | undefined> {
    const result = await this.transaction.execute(sql`
      SELECT requested_by_principal_id FROM workflow.approval_policy_requests
      WHERE organization_id = ${organizationId}::uuid AND id = ${requestId}::uuid
    `);
    const requester = result.rows[0]?.requested_by_principal_id;
    return requester === undefined ? undefined : String(requester);
  }

  async decide(organizationId: OrganizationId, requestId: string, approverId: string, decision: 'approved' | 'rejected', reason: string, decidedAt: Date) {
    const locked = await this.transaction.execute(sql`
      SELECT action, subject_id, expression FROM workflow.approval_policy_requests
      WHERE organization_id = ${organizationId}::uuid AND id = ${requestId}::uuid AND decision IS NULL FOR UPDATE
    `);
    const request = locked.rows[0];
    if (!request) return undefined;
    if (request.action === BUSINESS_REQUEST_APPROVAL_ACTION) {
      const question = await this.transaction.execute(sql`
        SELECT id FROM workflow.business_request_information
        WHERE organization_id = ${organizationId}::uuid AND approval_request_id = ${requestId}::uuid AND answered_at IS NULL
      `);
      if (question.rows.length) return undefined;
    }
    const update = await this.transaction.execute(sql`
      UPDATE workflow.approval_policy_assignments SET decision = ${decision}, reason = ${reason}, decided_at = ${decidedAt}
      WHERE organization_id = ${organizationId}::uuid AND request_id = ${requestId}::uuid
        AND approver_principal_id = ${approverId}::uuid AND decision IS NULL AND actionable = true
      RETURNING approver_principal_id
    `);
    if (!update.rows[0]) return undefined;
    const rows = await this.assignmentRows(organizationId, requestId);
    const expression = parseApprovalRule(request.expression);
    const votesByGroup = new Map<string, ApprovalVote[]>();
    for (const row of rows) {
      const votes = votesByGroup.get(row.groupId) ?? [];
      votes.push({ principalId: row.approverPrincipalId, decision: row.decision, reason: row.reason });
      votesByGroup.set(row.groupId, votes);
    }
    const resolution = resolveApprovalRule(expression, votesByGroup);
    for (const row of rows) {
      await this.transaction.execute(sql`
        UPDATE workflow.approval_policy_assignments SET actionable = ${resolution.status === 'pending' && row.decision === null && resolution.actionablePrincipalIds.includes(row.approverPrincipalId)}
        WHERE organization_id = ${organizationId}::uuid AND request_id = ${requestId}::uuid
          AND group_id = ${row.groupId}::uuid AND approver_principal_id = ${row.approverPrincipalId}::uuid
      `);
    }
    if (resolution.status !== 'pending') {
      await this.transaction.execute(sql`
        UPDATE workflow.approval_policy_requests SET decision = ${resolution.status}, decided_at = ${decidedAt}, reasons = ${JSON.stringify(resolution.reasons)}::jsonb
        WHERE organization_id = ${organizationId}::uuid AND id = ${requestId}::uuid AND decision IS NULL
      `);
    }
    return {
      assignments: await this.listForSubject(organizationId, String(request.action), String(request.subject_id)),
      expression,
      finalReasons: resolution.reasons,
      status: resolution.status,
    };
  }

  private async findRequestId(organizationId: OrganizationId, action: string, subjectId: string): Promise<string | undefined> {
    const result = await this.transaction.execute(sql`SELECT id FROM workflow.approval_policy_requests WHERE organization_id = ${organizationId}::uuid AND action = ${action} AND subject_id = ${subjectId}::uuid`);
    return result.rows[0] ? String(result.rows[0].id) : undefined;
  }

  private async assignmentRows(organizationId: OrganizationId, requestId: string): Promise<StoredAssignment[]> {
    const result = await this.transaction.execute(sql`
      SELECT a.group_id, a.mode, a.approver_principal_id, a.decision, a.reason, a.actionable,
        r.action, r.subject_id, r.id AS request_id, r.decision AS request_decision, r.reasons,
        r.requested_at, r.decided_at AS request_decided_at, a.decided_at AS assignment_decided_at
      FROM workflow.approval_policy_assignments a JOIN workflow.approval_policy_requests r
        ON r.organization_id = a.organization_id AND r.id = a.request_id
      WHERE a.organization_id = ${organizationId}::uuid AND a.request_id = ${requestId}::uuid
      ORDER BY a.group_id, a.approver_principal_id
    `);
    return result.rows.map((row) => toAssignment(row) as StoredAssignment);
  }
}

function flattenRule(rule: ApprovalRule): { groupId: string; mode: 'allOf' | 'oneOf' }[] {
  if ('groupId' in rule) return [{ groupId: rule.groupId, mode: rule.mode }];
  return (('allOf' in rule ? rule.allOf : rule.oneOf)).flatMap(flattenRule);
}
function toAssignment(row: Record<string, unknown>): PolicyApprovalAssignment {
  const reasonsValue = typeof row.reasons === 'string' ? JSON.parse(row.reasons) : row.reasons;
  return {
    requestId: String(row.request_id),
    action: String(row.action),
    subjectId: String(row.subject_id),
    approverPrincipalId: String(row.approver_principal_id) as PrincipalId,
    decision: row.decision === null ? null : row.decision as PolicyApprovalAssignment['decision'],
    requestDecision: row.request_decision === null ? null : row.request_decision as PolicyApprovalAssignment['requestDecision'],
    reasons: Array.isArray(reasonsValue) ? reasonsValue.map(String) : [],
    requestedAt: toDate(row.requested_at),
    decidedAt: row.request_decided_at === null ? null : toDate(row.request_decided_at),
    reason: row.reason === null ? null : String(row.reason),
    actionable: row.actionable === true,
    groupId: String(row.group_id),
    mode: row.mode as 'allOf' | 'oneOf',
  };
}
function toDate(value: unknown): Date { return value instanceof Date ? value : new Date(String(value)); }
