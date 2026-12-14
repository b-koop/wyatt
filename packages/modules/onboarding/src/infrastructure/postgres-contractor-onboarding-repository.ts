import { sql } from 'drizzle-orm';
import type { DatabaseTransaction } from '@wyatt/db';
import type { ExecutionContext } from '@wyatt/kernel';
import type { ContractorOnboardingRecord, OwnContractorOnboardingSummary } from '../contracts.js';
import type { ContractorOnboardingRepository } from '../application/ports.js';
import type { OwnContractorOnboardingReader } from '../application/list-own-contractor-onboardings.js';

export class PostgresContractorOnboardingRepository implements ContractorOnboardingRepository, OwnContractorOnboardingReader {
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

  async listOwn(context: ExecutionContext) {
    const result = await this.transaction.execute<OwnContractorOnboardingSummary>(sql`
      SELECT id, work_state AS "workState", to_char(start_date, 'YYYY-MM-DD') AS "startDate", status
      FROM onboarding.contractor_onboardings
      WHERE organization_id = ${context.organizationId}::uuid AND contractor_principal_id = ${context.principal.id}
      ORDER BY start_date, id
    `);
    return result.rows;
  }
}
