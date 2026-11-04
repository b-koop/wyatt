import { randomUUID } from 'node:crypto';
import { sql } from 'drizzle-orm';
import type { DatabaseTransaction } from '@wyatt/db';
import type { OrganizationId } from '@wyatt/kernel';
import type { ApprovalGateInput, ApprovalRequest, ApprovalRequestReader, RequestApprovalInput } from '../contracts.ts';
import type { ApprovalRequestRepository } from '../application/approval-request.ts';

export class PostgresApprovalRequestRepository implements ApprovalRequestRepository, ApprovalRequestReader {
  constructor(private readonly transaction: DatabaseTransaction) {}

  async createForRequirements(organizationId: OrganizationId, input: RequestApprovalInput, requesterPrincipalId: string, requestedAt: Date): Promise<readonly ApprovalRequest[]> {
    const requirements = await this.transaction.execute(sql`
      SELECT id, approver_principal_id FROM workflow.approval_requirements
      WHERE organization_id = ${organizationId}::uuid AND action = ${input.action}
      ORDER BY id
    `);
    const created: ApprovalRequest[] = [];
    for (const requirement of requirements.rows) {
      const result = await this.transaction.execute(sql`
        INSERT INTO workflow.approval_requests (
          organization_id, id, action, subject_id, requirement_id, approver_principal_id,
          requested_by_principal_id, requested_at
        ) VALUES (
          ${organizationId}::uuid, ${randomUUID()}::uuid, ${input.action}, ${input.subjectId}::uuid,
          ${String(requirement.id)}::uuid, ${String(requirement.approver_principal_id)}::uuid,
          ${requesterPrincipalId}::uuid, ${requestedAt}
        )
        ON CONFLICT (organization_id, action, subject_id, requirement_id) DO NOTHING
        RETURNING id, organization_id, action, subject_id, requirement_id,
          approver_principal_id, requested_by_principal_id, requested_at, decision, decided_at
      `);
      let row = result.rows[0];
      if (!row) {
        const existing = await this.transaction.execute(sql`
          SELECT id, organization_id, action, subject_id, requirement_id, approver_principal_id,
            requested_by_principal_id, requested_at, decision, decided_at
          FROM workflow.approval_requests
          WHERE organization_id = ${organizationId}::uuid AND action = ${input.action}
            AND subject_id = ${input.subjectId}::uuid AND requirement_id = ${String(requirement.id)}::uuid
        `);
        row = existing.rows[0];
      }
      if (row) created.push(toApprovalRequest(row));
    }
    return created;
  }

  async find(organizationId: OrganizationId, requestId: string): Promise<ApprovalRequest | undefined> {
    const result = await this.transaction.execute(sql`
      SELECT id, organization_id, action, subject_id, requirement_id, approver_principal_id,
        requested_by_principal_id, requested_at, decision, decided_at
      FROM workflow.approval_requests
      WHERE organization_id = ${organizationId}::uuid AND id = ${requestId}::uuid
    `);
    const row = result.rows[0];
    return row ? toApprovalRequest(row) : undefined;
  }

  async decide(organizationId: OrganizationId, requestId: string, decision: 'approved' | 'rejected', decidedAt: Date): Promise<ApprovalRequest | undefined> {
    const result = await this.transaction.execute(sql`
      UPDATE workflow.approval_requests SET decision = ${decision}, decided_at = ${decidedAt}
      WHERE organization_id = ${organizationId}::uuid AND id = ${requestId}::uuid AND decision IS NULL
      RETURNING id, organization_id, action, subject_id, requirement_id, approver_principal_id,
        requested_by_principal_id, requested_at, decision, decided_at
    `);
    const row = result.rows[0];
    return row ? toApprovalRequest(row) : undefined;
  }

  async listForSubject(organizationId: OrganizationId, input: ApprovalGateInput): Promise<readonly ApprovalRequest[]> {
    const result = await this.transaction.execute(sql`
      SELECT id, organization_id, action, subject_id, requirement_id, approver_principal_id,
        requested_by_principal_id, requested_at, decision, decided_at
      FROM workflow.approval_requests
      WHERE organization_id = ${organizationId}::uuid AND action = ${input.action}
        AND subject_id = ${input.subjectId}::uuid
      ORDER BY requirement_id
    `);
    return result.rows.map(toApprovalRequest);
  }
}

function toApprovalRequest(row: Record<string, unknown>): ApprovalRequest {
  return {
    id: String(row.id),
    organizationId: String(row.organization_id) as OrganizationId,
    action: String(row.action),
    subjectId: String(row.subject_id),
    requirementId: String(row.requirement_id),
    approverPrincipalId: String(row.approver_principal_id) as ApprovalRequest['approverPrincipalId'],
    requestedByPrincipalId: String(row.requested_by_principal_id) as ApprovalRequest['requestedByPrincipalId'],
    requestedAt: toDate(row.requested_at),
    decision: row.decision === null ? null : row.decision as ApprovalRequest['decision'],
    decidedAt: row.decided_at === null ? null : toDate(row.decided_at),
  };
}

function toDate(value: unknown): Date { return value instanceof Date ? value : new Date(String(value)); }
