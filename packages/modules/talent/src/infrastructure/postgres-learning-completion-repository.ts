import { randomUUID } from 'node:crypto';
import { sql } from 'drizzle-orm';
import type { DatabaseTransaction } from '@wyatt/db';
import type { OrganizationId, PrincipalId } from '@wyatt/kernel';
import type { LearningCompletion, RecordOwnLearningCompletionInput } from '../contracts.js';
import type { LearningCompletionRepository } from '../application/ports.js';

export class PostgresLearningCompletionRepository implements LearningCompletionRepository {
  constructor(private readonly transaction: DatabaseTransaction) {}

  async create(
    organizationId: OrganizationId,
    learnerPrincipalId: PrincipalId,
    input: RecordOwnLearningCompletionInput,
    recordedAt: Date,
  ): Promise<LearningCompletion> {
    const result = await this.transaction.execute(sql`
      INSERT INTO talent.learning_completions (
        organization_id, id, learner_principal_id, learning_reference, status, completion_date, recorded_at
      ) VALUES (
        ${organizationId}::uuid, ${randomUUID()}::uuid, ${learnerPrincipalId}, ${input.learningReference},
        'completed', ${input.completionDate}::date, ${recordedAt}
      )
      RETURNING organization_id, id, learner_principal_id, learning_reference, status,
        to_char(completion_date, 'YYYY-MM-DD') AS completion_date, recorded_at
    `);
    const row = result.rows[0];
    if (!row) throw new Error('Recorded learning completion was not returned by PostgreSQL');
    return {
      id: String(row.id),
      organizationId: String(row.organization_id) as OrganizationId,
      learnerPrincipalId: String(row.learner_principal_id) as PrincipalId,
      learningReference: String(row.learning_reference),
      status: 'completed',
      completionDate: String(row.completion_date),
      recordedAt: row.recorded_at instanceof Date ? row.recorded_at : new Date(String(row.recorded_at)),
    };
  }
}
