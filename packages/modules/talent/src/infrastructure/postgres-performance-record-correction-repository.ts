import { randomUUID } from 'node:crypto';
import { sql } from 'drizzle-orm';
import type { DatabaseTransaction } from '@wyatt/db';
import type { OrganizationId, PrincipalId } from '@wyatt/kernel';
import type { PerformanceRecordCorrection, RecordPerformanceRecordCorrectionInput } from '../contracts.js';
import type { PerformanceRecordCorrectionRepository } from '../application/ports.js';

export class PostgresPerformanceRecordCorrectionRepository implements PerformanceRecordCorrectionRepository {
  constructor(private readonly transaction: DatabaseTransaction) {}

  async create(
    organizationId: OrganizationId,
    administratorPrincipalId: PrincipalId,
    input: RecordPerformanceRecordCorrectionInput,
    recordedAt: Date,
  ): Promise<PerformanceRecordCorrection> {
    const result = await this.transaction.execute(sql`
      INSERT INTO talent.performance_record_corrections (
        organization_id, id, record_reference, previous_statement, corrected_statement,
        corrected_by_principal_id, recorded_at
      ) VALUES (
        ${organizationId}::uuid, ${randomUUID()}::uuid, ${input.recordReference}, ${input.disputedStatement},
        ${input.correctedStatement}, ${administratorPrincipalId}, ${recordedAt}
      )
      RETURNING organization_id, id, record_reference, previous_statement, corrected_statement,
        corrected_by_principal_id, recorded_at
    `);
    const row = result.rows[0];
    if (!row) throw new Error('Performance record correction was not returned by PostgreSQL');
    const correctedAt = row.recorded_at instanceof Date ? row.recorded_at : new Date(String(row.recorded_at));
    const correctedStatement = String(row.corrected_statement);
    return {
      id: String(row.id),
      organizationId: String(row.organization_id) as OrganizationId,
      recordReference: String(row.record_reference),
      currentStatement: correctedStatement,
      correctionHistory: [{
        previousStatement: String(row.previous_statement),
        correctedStatement,
        correctedByPrincipalId: String(row.corrected_by_principal_id) as PrincipalId,
        correctedAt,
      }],
    };
  }
}
