import { randomUUID } from 'node:crypto';
import { sql } from 'drizzle-orm';
import type { DatabaseTransaction } from '@wyatt/db';
import type { OrganizationId, PrincipalId } from '@wyatt/kernel';
import type { ApprovalGroup, ApprovalPolicy, ApprovalRule, ConfigureApprovalGroupInput, ConfigureApprovalPolicyInput } from '../contracts.ts';
import type { ApprovalPolicyConfigurationRepository } from '../application/configure-approval-policy.ts';

export class PostgresApprovalPolicyRepository implements ApprovalPolicyConfigurationRepository {
  constructor(private readonly transaction: DatabaseTransaction) {}

  async hasPolicy(organizationId: OrganizationId, action: string): Promise<boolean> {
    const result = await this.transaction.execute(sql`
      SELECT 1 FROM workflow.approval_policies
      WHERE organization_id = ${organizationId}::uuid AND action = ${action}
    `);
    return result.rows.length > 0;
  }

  async createGroup(organizationId: OrganizationId, input: ConfigureApprovalGroupInput, configuredBy: string, configuredAt: Date): Promise<ApprovalGroup | undefined> {
    const result = await this.transaction.execute(sql`
      INSERT INTO workflow.approval_groups (organization_id, id, name, approver_principal_ids, configured_by_principal_id, configured_at)
      VALUES (${organizationId}::uuid, ${randomUUID()}::uuid, ${input.name}, ARRAY[${sql.join(input.approverPrincipalIds.map((id) => sql`${id}::uuid`), sql`, `)}]::uuid[], ${configuredBy}::uuid, ${configuredAt})
      ON CONFLICT (organization_id, name) DO NOTHING
      RETURNING id, organization_id, name, approver_principal_ids, configured_by_principal_id, configured_at
    `);
    const row = result.rows[0];
    return row ? toGroup(row) : undefined;
  }

  async savePolicy(organizationId: OrganizationId, input: ConfigureApprovalPolicyInput, configuredBy: string, configuredAt: Date): Promise<ApprovalPolicy | undefined> {
    const groupIds = collectGroupIds(input.expression);
    const validGroups = await this.transaction.execute(sql`
      SELECT id FROM workflow.approval_groups
      WHERE organization_id = ${organizationId}::uuid AND id = ANY(ARRAY[${sql.join(groupIds.map((id) => sql`${id}::uuid`), sql`, `)}]::uuid[])
    `);
    if (validGroups.rows.length !== groupIds.length) return undefined;
    const result = await this.transaction.execute(sql`
      INSERT INTO workflow.approval_policies (organization_id, action, expression, configured_by_principal_id, configured_at)
      VALUES (${organizationId}::uuid, ${input.action}, ${JSON.stringify(input.expression)}::jsonb, ${configuredBy}::uuid, ${configuredAt})
      ON CONFLICT (organization_id, action) DO UPDATE SET expression = EXCLUDED.expression,
        configured_by_principal_id = EXCLUDED.configured_by_principal_id, configured_at = EXCLUDED.configured_at
      RETURNING organization_id, action, expression, configured_by_principal_id, configured_at
    `);
    const row = result.rows[0];
    return row ? toPolicy(row) : undefined;
  }
}

function collectGroupIds(rule: ApprovalRule): string[] {
  if ('groupId' in rule) return [rule.groupId];
  return [...new Set((('allOf' in rule ? rule.allOf : rule.oneOf)).flatMap(collectGroupIds))];
}
function toGroup(row: Record<string, unknown>): ApprovalGroup {
  return {
    id: String(row.id),
    organizationId: String(row.organization_id) as OrganizationId,
    name: String(row.name),
    approverPrincipalIds: (row.approver_principal_ids as string[]).map((id) => id as PrincipalId),
    configuredByPrincipalId: String(row.configured_by_principal_id) as ApprovalGroup['configuredByPrincipalId'],
    configuredAt: toDate(row.configured_at),
  };
}
function toPolicy(row: Record<string, unknown>): ApprovalPolicy {
  const expression = typeof row.expression === 'string' ? JSON.parse(row.expression) : row.expression;
  return {
    organizationId: String(row.organization_id) as OrganizationId,
    action: String(row.action),
    expression: expression as ApprovalRule,
    configuredByPrincipalId: String(row.configured_by_principal_id) as ApprovalPolicy['configuredByPrincipalId'],
    configuredAt: toDate(row.configured_at),
  };
}
function toDate(value: unknown): Date { return value instanceof Date ? value : new Date(String(value)); }
