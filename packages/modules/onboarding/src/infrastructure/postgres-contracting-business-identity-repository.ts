import { sql } from 'drizzle-orm';
import type { DatabaseTransaction } from '@wyatt/db';
import type { OrganizationId, PrincipalId } from '@wyatt/kernel';
import type { ContractingBusinessIdentityRecord, ContractingBusinessIdentityRepository } from '../application/ports.js';

export class PostgresContractingBusinessIdentityRepository implements ContractingBusinessIdentityRepository {
  constructor(private readonly transaction: DatabaseTransaction) {}

  async save(record: ContractingBusinessIdentityRecord): Promise<ContractingBusinessIdentityRecord> {
    const result = await this.transaction.execute(sql`
      INSERT INTO onboarding.contracting_business_identities
        (organization_id, legal_name, business_address, confirmed_by_principal_id, confirmed_at)
      VALUES
        (${record.organizationId}::uuid, ${record.legalName}, ${record.businessAddress}, ${record.confirmedByPrincipalId}, ${record.confirmedAt})
      ON CONFLICT (organization_id) DO UPDATE SET
        legal_name = EXCLUDED.legal_name,
        business_address = EXCLUDED.business_address,
        confirmed_by_principal_id = EXCLUDED.confirmed_by_principal_id,
        confirmed_at = EXCLUDED.confirmed_at
      RETURNING organization_id, legal_name, business_address, confirmed_by_principal_id, confirmed_at
    `);
    const row = result.rows[0];
    if (!row) throw new Error('Contracting business identity save did not return its persisted row');
    return mapRecord(row);
  }
}

function mapRecord(row: Record<string, unknown>): ContractingBusinessIdentityRecord {
  return {
    organizationId: String(row.organization_id) as OrganizationId,
    legalName: String(row.legal_name),
    businessAddress: String(row.business_address),
    confirmedByPrincipalId: String(row.confirmed_by_principal_id) as PrincipalId,
    confirmedAt: row.confirmed_at instanceof Date ? row.confirmed_at : new Date(String(row.confirmed_at)),
  };
}
