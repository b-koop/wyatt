import { sql } from 'drizzle-orm';
import type { DatabaseTransaction } from '@wyatt/db';
import type { ContractorOnboardingRecord } from '../contracts.js';
import type { ContractorOnboardingRepository } from '../application/ports.js';

export class PostgresContractorOnboardingRepository implements ContractorOnboardingRepository {
  constructor(private readonly transaction: DatabaseTransaction) {}

  async save(record: ContractorOnboardingRecord): Promise<ContractorOnboardingRecord | undefined> {
    const id = record.id;
    const result = await this.transaction.execute(sql`
      INSERT INTO onboarding.contractor_onboardings (
        organization_id, id, contractor_principal_id, work_state, start_date, status
      ) VALUES (
        ${record.organizationId}::uuid, ${id}::uuid, ${record.contractorPrincipalId}, ${record.workState}, ${record.startDate}::date, ${record.status}
      )
      RETURNING id, organization_id, contractor_principal_id, work_state, start_date, status
    `);
    const row = result.rows[0];
    return row ? {
      id: String(row.id),
      organizationId: String(row.organization_id) as ContractorOnboardingRecord['organizationId'],
      contractorPrincipalId: String(row.contractor_principal_id) as ContractorOnboardingRecord['contractorPrincipalId'],
      workState: String(row.work_state),
      startDate: row.start_date instanceof Date ? row.start_date.toISOString().slice(0, 10) : String(row.start_date).slice(0, 10),
      status: 'pending',
    } : undefined;
  }
}
