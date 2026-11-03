import { randomUUID } from 'node:crypto';
import { sql } from 'drizzle-orm';
import type { DatabaseTransaction } from '@wyatt/db';
import type { OrganizationId, PrincipalId } from '@wyatt/kernel';
import type { PerformanceObjective, RecordOwnPerformanceObjectiveInput } from '../contracts.js';
import type { PerformanceObjectiveRepository } from '../application/ports.js';

export class PostgresPerformanceObjectiveRepository implements PerformanceObjectiveRepository {
  constructor(private readonly transaction: DatabaseTransaction) {}

  async create(
    organizationId: OrganizationId,
    workerPrincipalId: PrincipalId,
    input: RecordOwnPerformanceObjectiveInput,
    recordedAt: Date,
  ): Promise<PerformanceObjective> {
    const result = await this.transaction.execute(sql`
      INSERT INTO talent.performance_objectives (
        organization_id, id, worker_principal_id, objective, success_measure, review_date, recorded_at
      ) VALUES (
        ${organizationId}::uuid, ${randomUUID()}::uuid, ${workerPrincipalId}, ${input.objective},
        ${input.successMeasure}, ${input.reviewDate}::date, ${recordedAt}
      )
      RETURNING organization_id, id, worker_principal_id, objective, success_measure,
        to_char(review_date, 'YYYY-MM-DD') AS review_date, recorded_at
    `);
    const row = result.rows[0];
    if (!row) throw new Error('Recorded performance objective was not returned by PostgreSQL');
    return {
      id: String(row.id),
      organizationId: String(row.organization_id) as OrganizationId,
      workerPrincipalId: String(row.worker_principal_id) as PrincipalId,
      objective: String(row.objective),
      successMeasure: String(row.success_measure),
      reviewDate: String(row.review_date),
      recordedAt: row.recorded_at instanceof Date ? row.recorded_at : new Date(String(row.recorded_at)),
    };
  }
}
