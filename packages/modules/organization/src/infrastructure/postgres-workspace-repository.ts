import { sql } from 'drizzle-orm';
import type { DatabaseTransaction } from '@wyatt/db';
import type { OrganizationId, PrincipalId } from '@wyatt/kernel';
import type { ContractorInvitationExpiryReader, ContractorInvitationExpiryRepository, WorkspaceRecord, WorkspaceRepository } from '../application/ports.ts';

export class PostgresWorkspaceRepository implements WorkspaceRepository, ContractorInvitationExpiryRepository, ContractorInvitationExpiryReader {
  constructor(private readonly transaction: DatabaseTransaction) {}

  async create(record: WorkspaceRecord): Promise<WorkspaceRecord> {
    const result = await this.transaction.execute(sql`
      INSERT INTO organization.workspaces
        (organization_id, name, primary_operating_jurisdiction, created_by_principal_id)
      VALUES
        (${record.id}::uuid, ${record.name}, ${record.primaryOperatingJurisdiction}, ${record.createdByPrincipalId})
      RETURNING organization_id, name, primary_operating_jurisdiction, created_by_principal_id
    `);
    const row = result.rows[0];
    if (!row) throw new Error('Workspace insert did not return its persisted row');
    return mapWorkspaceRow(row);
  }

  async find(organizationId: OrganizationId): Promise<WorkspaceRecord | undefined> {
    const result = await this.transaction.execute(sql`
      SELECT organization_id, name, primary_operating_jurisdiction, created_by_principal_id
      FROM organization.workspaces
      WHERE organization_id = ${organizationId}::uuid
    `);
    const row = result.rows[0];
    return row ? mapWorkspaceRow(row) : undefined;
  }

  async setContractorInvitationExpiryDays(
    organizationId: OrganizationId,
    expiryDays: number,
  ): Promise<number | undefined> {
    const result = await this.transaction.execute(sql`
      UPDATE organization.workspaces
      SET contractor_invitation_expiry_days = ${expiryDays}
      WHERE organization_id = ${organizationId}::uuid
      RETURNING contractor_invitation_expiry_days
    `);
    const row = result.rows[0];
    return row ? Number(row.contractor_invitation_expiry_days) : undefined;
  }
  async getContractorInvitationExpiryDays(organizationId: OrganizationId): Promise<number | undefined> {
    const result = await this.transaction.execute(sql`
      SELECT contractor_invitation_expiry_days
      FROM organization.workspaces
      WHERE organization_id = ${organizationId}::uuid
    `);
    const row = result.rows[0];
    return row?.contractor_invitation_expiry_days === null || !row
      ? undefined
      : Number(row.contractor_invitation_expiry_days);
  }
}

function mapWorkspaceRow(row: Record<string, unknown>): WorkspaceRecord {
  return {
    id: String(row.organization_id) as OrganizationId,
    name: String(row.name),
    primaryOperatingJurisdiction: String(row.primary_operating_jurisdiction),
    createdByPrincipalId: String(row.created_by_principal_id) as PrincipalId,
  };
}
