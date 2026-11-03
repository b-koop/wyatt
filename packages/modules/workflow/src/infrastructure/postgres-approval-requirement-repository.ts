import { randomUUID } from 'node:crypto';
import { sql } from 'drizzle-orm';
import type { DatabaseTransaction } from '@wyatt/db';
import type { OrganizationId } from '@wyatt/kernel';
import type { ApprovalRequirement, ApprovalRequirementReader, ConfigureApprovalRequirementInput } from '../contracts.ts';
import type { ApprovalRequirementRepository } from '../application/approval-requirement.ts';

export class PostgresApprovalRequirementRepository implements ApprovalRequirementRepository, ApprovalRequirementReader {
  constructor(private readonly transaction: DatabaseTransaction) {}

  async create(
    organizationId: OrganizationId,
    input: ConfigureApprovalRequirementInput,
    configuredByPrincipalId: string,
    configuredAt: Date,
  ): Promise<ApprovalRequirement | undefined> {
    const result = await this.transaction.execute(sql`
      INSERT INTO workflow.approval_requirements (
        organization_id, id, action, name, approver_principal_id, configured_by_principal_id, configured_at
      ) VALUES (
        ${organizationId}::uuid, ${randomUUID()}::uuid, ${input.action}, ${input.name},
        ${input.approverPrincipalId}::uuid, ${configuredByPrincipalId}::uuid, ${configuredAt}
      )
      ON CONFLICT (organization_id, action, name) DO NOTHING
      RETURNING id, organization_id, action, name, approver_principal_id,
        configured_by_principal_id, configured_at
    `);
    const row = result.rows[0];
    return row ? toRequirement(row) : undefined;
  }

  async listRequired(organizationId: OrganizationId, action: string): Promise<readonly ApprovalRequirement[]> {
    const result = await this.transaction.execute(sql`
      SELECT id, organization_id, action, name, approver_principal_id,
        configured_by_principal_id, configured_at
      FROM workflow.approval_requirements
      WHERE organization_id = ${organizationId}::uuid AND action = ${action}
      ORDER BY id
    `);
    return result.rows.map(toRequirement);
  }
}

function toRequirement(row: Record<string, unknown>): ApprovalRequirement {
  return {
    id: String(row.id),
    organizationId: String(row.organization_id) as OrganizationId,
    action: String(row.action),
    name: String(row.name),
    approverPrincipalId: String(row.approver_principal_id) as ApprovalRequirement['approverPrincipalId'],
    configuredByPrincipalId: String(row.configured_by_principal_id) as ApprovalRequirement['configuredByPrincipalId'],
    configuredAt: row.configured_at instanceof Date ? row.configured_at : new Date(String(row.configured_at)),
  };
}
