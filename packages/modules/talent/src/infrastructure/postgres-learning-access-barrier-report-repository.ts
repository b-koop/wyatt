import { randomUUID } from 'node:crypto';
import { sql } from 'drizzle-orm';
import type { DatabaseTransaction } from '@wyatt/db';
import type { OrganizationId, PrincipalId } from '@wyatt/kernel';
import type { LearningAccessBarrierReport, ReportOwnLearningAccessBarrierInput } from '../contracts.js';
import type { LearningAccessBarrierReportRepository } from '../application/ports.js';

export class PostgresLearningAccessBarrierReportRepository implements LearningAccessBarrierReportRepository {
  constructor(private readonly transaction: DatabaseTransaction) {}

  async create(
    organizationId: OrganizationId,
    workerPrincipalId: PrincipalId,
    input: ReportOwnLearningAccessBarrierInput,
    recordedAt: Date,
  ): Promise<LearningAccessBarrierReport> {
    const result = await this.transaction.execute(sql`
      INSERT INTO talent.learning_access_barrier_reports (
        organization_id, id, worker_principal_id, assignment_reference, access_barrier, status, recorded_at
      ) VALUES (
        ${organizationId}::uuid, ${randomUUID()}::uuid, ${workerPrincipalId}, ${input.assignmentReference},
        ${input.accessBarrier}, 'unresolved', ${recordedAt}
      )
      RETURNING organization_id, id, worker_principal_id, assignment_reference, access_barrier, status, recorded_at
    `);
    const row = result.rows[0];
    if (!row) throw new Error('Learning access-barrier report was not returned by PostgreSQL');
    return {
      id: String(row.id),
      organizationId: String(row.organization_id) as OrganizationId,
      workerPrincipalId: String(row.worker_principal_id) as PrincipalId,
      assignmentReference: String(row.assignment_reference),
      accessBarrier: String(row.access_barrier),
      status: String(row.status) as LearningAccessBarrierReport['status'],
      supportNeeded: true,
      recordedAt: row.recorded_at instanceof Date ? row.recorded_at : new Date(String(row.recorded_at)),
    };
  }
}
