import { randomUUID } from 'node:crypto';
import { sql } from 'drizzle-orm';
import type { DatabaseTransaction } from '@wyatt/db';
import type { ExecutionContext } from '@wyatt/kernel';
import type { RecordWorkAssetAcquisitionInput, WorkAssetAcquisition } from '../contracts.js';
import type { WorkAssetRepository } from '../application/work-asset.js';

export class PostgresWorkAssetRepository implements WorkAssetRepository {
  constructor(private readonly transaction: DatabaseTransaction) {}

  async record(context: ExecutionContext, input: RecordWorkAssetAcquisitionInput): Promise<string | undefined> {
    const id = randomUUID();
    const result = await this.transaction.execute(sql`
      INSERT INTO finance.work_assets
        (organization_id, id, asset_reference, description, amount_minor, currency, accounting_classification,
          custodian_reference, recorded_by, recorded_at)
      VALUES (${context.organizationId}::uuid, ${id}::uuid, ${input.assetReference}, ${input.description},
        ${input.amountMinor}::bigint, ${input.currency}, ${input.accountingClassification}, ${input.custodianReference},
        ${context.principal.id}, ${context.now})
      ON CONFLICT (organization_id, asset_reference) DO NOTHING
      RETURNING id
    `);
    return result.rows.length ? id : undefined;
  }

  async find(context: ExecutionContext, id: string): Promise<WorkAssetAcquisition | undefined> {
    const result = await this.transaction.execute<
      Omit<WorkAssetAcquisition, 'amountMinor' | 'recordedAt'> & { amountMinor: string; recordedAt: string }
    >(sql`
      SELECT id, asset_reference AS "assetReference", description, amount_minor::text AS "amountMinor", currency,
        accounting_classification AS "accountingClassification", custodian_reference AS "custodianReference",
        recorded_at AS "recordedAt"
      FROM finance.work_assets
      WHERE organization_id = ${context.organizationId}::uuid AND id = ${id}::uuid
    `);
    const row = result.rows[0];
    return row && { ...row, amountMinor: Number(row.amountMinor), recordedAt: new Date(row.recordedAt) };
  }
}
