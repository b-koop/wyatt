import { sql } from 'drizzle-orm';
import type { DatabaseTransaction } from '@wyatt/db';
import type { OrganizationId, PrincipalId } from '@wyatt/kernel';
import type {
  ContractorInvitationRedemptionRepository,
  ContractingBusinessIdentityRecord,
  ContractorInvitationRecord,
  ContractorInvitationRepository,
} from '../application/ports.ts';

export class PostgresContractorInvitationRepository implements ContractorInvitationRepository, ContractorInvitationRedemptionRepository {
  constructor(private readonly transaction: DatabaseTransaction) {}

  async findContractingBusinessIdentity(organizationId: OrganizationId): Promise<ContractingBusinessIdentityRecord | undefined> {
    const result = await this.transaction.execute(sql`
      SELECT organization_id, legal_name, business_address, confirmed_by_principal_id, confirmed_at
      FROM onboarding.contracting_business_identities
      WHERE organization_id = ${organizationId}::uuid
    `);
    const row = result.rows[0];
    return row ? {
      organizationId: String(row.organization_id) as OrganizationId,
      legalName: String(row.legal_name),
      businessAddress: String(row.business_address),
      confirmedByPrincipalId: String(row.confirmed_by_principal_id) as PrincipalId,
      confirmedAt: row.confirmed_at instanceof Date ? row.confirmed_at : new Date(String(row.confirmed_at)),
    } : undefined;
  }

  async saveInvitation(record: ContractorInvitationRecord): Promise<ContractorInvitationRecord | undefined> {
    const result = await this.transaction.execute(sql`
      INSERT INTO onboarding.contractor_invitations (
        organization_id, id, contractor_name, destination_email, token_hash, expires_at,
        status, issued_by_principal_id, issued_at
      ) VALUES (
        ${record.organizationId}::uuid, ${record.id}::uuid, ${record.contractorName}, ${record.destinationEmail},
        ${record.tokenHash}, ${record.expiresAt}, ${record.status}, ${record.issuedByPrincipalId}, ${record.issuedAt}
      )
      ON CONFLICT DO NOTHING
      RETURNING organization_id, id, contractor_name, destination_email, token_hash,
        expires_at, status, issued_by_principal_id, issued_at
    `);
    const row = result.rows[0];
    return row ? {
      id: String(row.id),
      organizationId: String(row.organization_id) as OrganizationId,
      contractorName: String(row.contractor_name),
      destinationEmail: String(row.destination_email),
      tokenHash: row.token_hash as Uint8Array,
      expiresAt: row.expires_at instanceof Date ? row.expires_at : new Date(String(row.expires_at)),
      status: String(row.status) as 'pending',
      issuedByPrincipalId: String(row.issued_by_principal_id) as PrincipalId,
      issuedAt: row.issued_at instanceof Date ? row.issued_at : new Date(String(row.issued_at)),
    } : undefined;
  }

  async findPendingInvitation(organizationId: OrganizationId, invitationId: string): Promise<ContractorInvitationRecord | undefined> {
    const result = await this.transaction.execute(sql`
      SELECT organization_id, id, contractor_name, destination_email, token_hash,
        expires_at, status, issued_by_principal_id, issued_at
      FROM onboarding.contractor_invitations
      WHERE organization_id = ${organizationId}::uuid
        AND id = ${invitationId}::uuid
        AND status = 'pending'
      FOR UPDATE
    `);
    const row = result.rows[0];
    return row ? {
      id: String(row.id),
      organizationId: String(row.organization_id) as OrganizationId,
      contractorName: String(row.contractor_name),
      destinationEmail: String(row.destination_email),
      tokenHash: row.token_hash as Uint8Array,
      expiresAt: row.expires_at instanceof Date ? row.expires_at : new Date(String(row.expires_at)),
      status: 'pending',
      issuedByPrincipalId: String(row.issued_by_principal_id) as PrincipalId,
      issuedAt: row.issued_at instanceof Date ? row.issued_at : new Date(String(row.issued_at)),
    } : undefined;
  }

  async rotatePendingInvitationToken(
    organizationId: OrganizationId,
    invitationId: string,
    tokenHash: Uint8Array,
  ): Promise<ContractorInvitationRecord | undefined> {
    const result = await this.transaction.execute(sql`
      UPDATE onboarding.contractor_invitations
      SET token_hash = ${tokenHash}
      WHERE organization_id = ${organizationId}::uuid
        AND id = ${invitationId}::uuid
        AND status = 'pending'
      RETURNING organization_id, id, contractor_name, destination_email, token_hash,
        expires_at, status, issued_by_principal_id, issued_at
    `);
    const row = result.rows[0];
    return row ? {
      id: String(row.id),
      organizationId: String(row.organization_id) as OrganizationId,
      contractorName: String(row.contractor_name),
      destinationEmail: String(row.destination_email),
      tokenHash: row.token_hash as Uint8Array,
      expiresAt: row.expires_at instanceof Date ? row.expires_at : new Date(String(row.expires_at)),
      status: 'pending',
      issuedByPrincipalId: String(row.issued_by_principal_id) as PrincipalId,
      issuedAt: row.issued_at instanceof Date ? row.issued_at : new Date(String(row.issued_at)),
    } : undefined;
  }

  async findPendingInvitationByToken(organizationId: OrganizationId, tokenHash: Uint8Array): Promise<ContractorInvitationRecord | undefined> {
    const result = await this.transaction.execute(sql`
      SELECT organization_id, id, contractor_name, destination_email, token_hash,
        expires_at, status, issued_by_principal_id, issued_at
      FROM onboarding.contractor_invitations
      WHERE organization_id = ${organizationId}::uuid
        AND token_hash = ${tokenHash}
        AND status = 'pending'
      FOR UPDATE
    `);
    const row = result.rows[0];
    return row ? {
      id: String(row.id),
      organizationId: String(row.organization_id) as OrganizationId,
      contractorName: String(row.contractor_name),
      destinationEmail: String(row.destination_email),
      tokenHash: row.token_hash as Uint8Array,
      expiresAt: row.expires_at instanceof Date ? row.expires_at : new Date(String(row.expires_at)),
      status: 'pending',
      issuedByPrincipalId: String(row.issued_by_principal_id) as PrincipalId,
      issuedAt: row.issued_at instanceof Date ? row.issued_at : new Date(String(row.issued_at)),
    } : undefined;
  }

  async redeemInvitation(organizationId: OrganizationId, invitationId: string, principalId: PrincipalId, redeemedAt: Date): Promise<boolean> {
    const result = await this.transaction.execute(sql`
      UPDATE onboarding.contractor_invitations
      SET status = 'redeemed', redeemed_by_principal_id = ${principalId}, redeemed_at = ${redeemedAt}
      WHERE organization_id = ${organizationId}::uuid
        AND id = ${invitationId}::uuid
        AND status = 'pending'
        AND expires_at > ${redeemedAt}
      RETURNING id
    `);
    return result.rowCount === 1;
  }
}
