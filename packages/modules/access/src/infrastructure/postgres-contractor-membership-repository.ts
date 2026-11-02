import { sql } from 'drizzle-orm';
import type { DatabaseTransaction } from '@wyatt/db';
import type { OrganizationId, PrincipalId } from '@wyatt/kernel';
import type { ContractorMembership } from '../contracts.ts';
import type { ContractorMembershipRepository } from '../application/ports.ts';

export class PostgresContractorMembershipRepository implements ContractorMembershipRepository {
  constructor(private readonly transaction: DatabaseTransaction) {}

  async find(organizationId: OrganizationId, principalId: PrincipalId): Promise<ContractorMembership | undefined> {
    const result = await this.transaction.execute(sql`
      SELECT organization_id, principal_id, invitation_id, granted_at
      FROM access.contractor_memberships
      WHERE organization_id = ${organizationId}::uuid
        AND principal_id = ${principalId}
    `);
    return result.rows[0] ? toMembership(result.rows[0]) : undefined;
  }

  async grantFromInvitation(membership: ContractorMembership): Promise<ContractorMembership | undefined> {
    const result = await this.transaction.execute(sql`
      INSERT INTO access.contractor_memberships (
        organization_id, principal_id, invitation_id, granted_at
      ) VALUES (
        ${membership.organizationId}::uuid, ${membership.principalId}, ${membership.invitationId}::uuid, ${membership.grantedAt}
      )
      ON CONFLICT DO NOTHING
      RETURNING organization_id, principal_id, invitation_id, granted_at
    `);
    if (result.rows[0]) return toMembership(result.rows[0]);
    return this.find(membership.organizationId, membership.principalId);
  }
}

function toMembership(row: Record<string, unknown>): ContractorMembership {
  return {
    organizationId: String(row.organization_id) as OrganizationId,
    principalId: String(row.principal_id) as PrincipalId,
    invitationId: String(row.invitation_id),
    grantedAt: row.granted_at instanceof Date ? row.granted_at : new Date(String(row.granted_at)),
  };
}
