import { randomUUID } from 'node:crypto';
import { sql } from 'drizzle-orm';
import type { DatabaseTransaction } from '@wyatt/db';
import type { OrganizationId, PrincipalId } from '@wyatt/kernel';
import type { PerformanceReviewResponse, RecordOwnPerformanceReviewResponseInput } from '../contracts.js';
import type { PerformanceReviewResponseRepository } from '../application/ports.js';

export class PostgresPerformanceReviewResponseRepository implements PerformanceReviewResponseRepository {
  constructor(private readonly transaction: DatabaseTransaction) {}

  async create(
    organizationId: OrganizationId,
    workerPrincipalId: PrincipalId,
    input: RecordOwnPerformanceReviewResponseInput,
    recordedAt: Date,
  ): Promise<PerformanceReviewResponse> {
    const result = await this.transaction.execute(sql`
      INSERT INTO talent.performance_review_responses (
        organization_id, id, worker_principal_id, review_reference, disputed_statement, response, recorded_at
      ) VALUES (
        ${organizationId}::uuid, ${randomUUID()}::uuid, ${workerPrincipalId}, ${input.reviewReference},
        ${input.disputedStatement}, ${input.response}, ${recordedAt}
      )
      RETURNING organization_id, id, worker_principal_id, review_reference, disputed_statement, response, recorded_at
    `);
    const row = result.rows[0];
    if (!row) throw new Error('Recorded performance review response was not returned by PostgreSQL');
    return {
      id: String(row.id),
      organizationId: String(row.organization_id) as OrganizationId,
      workerPrincipalId: String(row.worker_principal_id) as PrincipalId,
      reviewReference: String(row.review_reference),
      disputedStatement: String(row.disputed_statement),
      response: String(row.response),
      recordedAt: row.recorded_at instanceof Date ? row.recorded_at : new Date(String(row.recorded_at)),
    };
  }
}
