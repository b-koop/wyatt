import { randomUUID } from 'node:crypto';
import { sql } from 'drizzle-orm';
import type { DatabaseTransaction } from '@wyatt/db';
import type { OrganizationId, PrincipalId } from '@wyatt/kernel';
import type { CompletePerformanceReviewInput, PerformanceReview, PerformanceReviewWorkerComment } from '../contracts.js';
import type { PerformanceReviewRepository } from '../application/ports.js';

export class PostgresPerformanceReviewRepository implements PerformanceReviewRepository {
  constructor(private readonly transaction: DatabaseTransaction) {}

  async create(
    organizationId: OrganizationId,
    managerPrincipalId: PrincipalId,
    input: CompletePerformanceReviewInput,
    recordedAt: Date,
  ): Promise<PerformanceReview | undefined> {
    const objectiveResult = await this.transaction.execute(sql`
      SELECT id, objective, success_measure, to_char(review_date, 'YYYY-MM-DD') AS review_date
      FROM talent.performance_objectives
      WHERE organization_id = ${organizationId}::uuid
        AND id::text = ${input.objectiveReference}
        AND worker_principal_id = ${input.workerPrincipalId}
    `);
    const objectiveRow = objectiveResult.rows[0];
    if (!objectiveRow) return undefined;

    const responseResult = await this.transaction.execute(sql`
      SELECT disputed_statement, response
      FROM talent.performance_review_responses
      WHERE organization_id = ${organizationId}::uuid
        AND worker_principal_id = ${input.workerPrincipalId}
        AND review_reference = ${input.reviewReference}
      ORDER BY recorded_at ASC, id ASC
    `);
    if (responseResult.rows.length === 0) return undefined;
    const workerComments: PerformanceReviewWorkerComment[] = responseResult.rows.map((row) => ({
      disputedStatement: String(row.disputed_statement),
      response: String(row.response),
    }));

    const result = await this.transaction.execute(sql`
      INSERT INTO talent.performance_reviews (
        organization_id, id, manager_principal_id, worker_principal_id, objective_id,
        review_reference, feedback_date, evidence, outcome, worker_comments, agreed_next_steps, recorded_at
      ) VALUES (
        ${organizationId}::uuid, ${randomUUID()}::uuid, ${managerPrincipalId}, ${input.workerPrincipalId},
        ${String(objectiveRow.id)}::uuid, ${input.reviewReference}, ${input.feedbackDate}::date, ${input.evidence},
        ${input.outcome}, ${JSON.stringify(workerComments)}::jsonb, ${input.agreedNextSteps}, ${recordedAt}
      )
      RETURNING organization_id, id, manager_principal_id, worker_principal_id, review_reference,
        to_char(feedback_date, 'YYYY-MM-DD') AS feedback_date, evidence, outcome, agreed_next_steps, recorded_at
    `);
    const row = result.rows[0];
    if (!row) throw new Error('Completed performance review was not returned by PostgreSQL');

    return {
      id: String(row.id),
      organizationId: String(row.organization_id) as OrganizationId,
      managerPrincipalId: String(row.manager_principal_id) as PrincipalId,
      workerPrincipalId: String(row.worker_principal_id) as PrincipalId,
      objectiveReference: String(objectiveRow.id),
      objective: {
        objective: String(objectiveRow.objective),
        successMeasure: String(objectiveRow.success_measure),
        reviewDate: String(objectiveRow.review_date),
      },
      reviewReference: String(row.review_reference),
      feedbackDate: String(row.feedback_date),
      evidence: String(row.evidence),
      outcome: String(row.outcome),
      workerComments,
      agreedNextSteps: String(row.agreed_next_steps),
      recordedAt: row.recorded_at instanceof Date ? row.recorded_at : new Date(String(row.recorded_at)),
    };
  }
}
