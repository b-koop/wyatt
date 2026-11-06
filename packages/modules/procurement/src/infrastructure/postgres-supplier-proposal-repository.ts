import { randomUUID } from 'node:crypto';
import { sql } from 'drizzle-orm';
import type { DatabaseTransaction } from '@wyatt/db';
import type { OrganizationId, PrincipalId } from '@wyatt/kernel';
import type { ProposedSupplier, ProposeSupplierInput } from '../contracts.js';
import type { SupplierProposalRepository } from '../application/ports.js';

export class PostgresSupplierProposalRepository implements SupplierProposalRepository {
  constructor(private readonly transaction: DatabaseTransaction) {}

  async create(
    organizationId: OrganizationId,
    proposedByPrincipalId: PrincipalId,
    input: ProposeSupplierInput,
    proposedAt: Date,
  ): Promise<ProposedSupplier> {
    const result = await this.transaction.execute(sql`
      INSERT INTO procurement.supplier_proposals (
        organization_id, id, proposed_by_principal_id, business_identity, contact_details, status, proposed_at
      ) VALUES (
        ${organizationId}::uuid, ${randomUUID()}::uuid, ${proposedByPrincipalId},
        ${input.businessIdentity}, ${input.contactDetails}, 'proposed', ${proposedAt}
      )
      RETURNING id, organization_id, proposed_by_principal_id, business_identity,
        contact_details, status, proposed_at
    `);
    const row = result.rows[0];
    if (!row) throw new Error('Supplier proposal insert returned no row');
    return {
      id: String(row.id),
      organizationId: String(row.organization_id) as OrganizationId,
      proposedByPrincipalId: String(row.proposed_by_principal_id) as PrincipalId,
      businessIdentity: String(row.business_identity),
      contactDetails: String(row.contact_details),
      status: 'proposed',
      proposedAt: row.proposed_at instanceof Date ? row.proposed_at : new Date(String(row.proposed_at)),
    };
  }
}
