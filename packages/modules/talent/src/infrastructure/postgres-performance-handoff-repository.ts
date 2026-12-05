import { sql } from 'drizzle-orm';
import type { DatabaseTransaction } from '@wyatt/db';
import type { ExecutionContext } from '@wyatt/kernel';
import type { PerformanceHandoff, RecordPerformanceFeedbackInput } from '../contracts.ts';
import type { PerformanceHandoffRepository } from '../application/performance-handoff.ts';

export class PostgresPerformanceHandoffRepository implements PerformanceHandoffRepository {
  constructor(private readonly transaction: DatabaseTransaction) {}

  async recordFeedback(context: ExecutionContext, input: RecordPerformanceFeedbackInput) {
    const result = await this.transaction.execute(sql`
      INSERT INTO talent.performance_feedback
        (organization_id, objective_id, author_principal_id, feedback, feedback_date, recorded_at)
      SELECT organization_id, id, ${context.principal.id}, ${input.feedback}, ${input.feedbackDate}::date, ${context.now}
      FROM talent.performance_objectives
      WHERE organization_id = ${context.organizationId}::uuid AND id = ${input.objectiveId}::uuid
        AND worker_principal_id = ${input.workerPrincipalId} AND recorded_at <= ${context.now}
      RETURNING id
    `);
    return result.rows.length > 0;
  }

  async read(context: ExecutionContext, workerPrincipalId: string): Promise<PerformanceHandoff> {
    const result = await this.transaction.execute<{
      objectiveId: string; objective: string; successMeasure: string; reviewDate: string; objectiveRecordedAt: Date;
      feedback: string | null; feedbackDate: string | null; feedbackAuthor: string | null; feedbackRecordedAt: Date | null;
    }>(sql`
      SELECT objective.id AS "objectiveId", objective.objective, objective.success_measure AS "successMeasure",
        objective.review_date::text AS "reviewDate", objective.recorded_at AS "objectiveRecordedAt",
        feedback.feedback, feedback.feedback_date::text AS "feedbackDate",
        feedback.author_principal_id AS "feedbackAuthor", feedback.recorded_at AS "feedbackRecordedAt"
      FROM talent.performance_objectives objective
      LEFT JOIN talent.performance_feedback feedback
        ON feedback.organization_id = objective.organization_id AND feedback.objective_id = objective.id
        AND feedback.recorded_at <= ${context.now}
      WHERE objective.organization_id = ${context.organizationId}::uuid
        AND objective.worker_principal_id = ${workerPrincipalId} AND objective.recorded_at <= ${context.now}
      ORDER BY objective.recorded_at, objective.id, feedback.feedback_date, feedback.recorded_at, feedback.id
    `);
    const objectives = new Map<string, PerformanceHandoff['objectives'][number]>();
    const feedback: PerformanceHandoff['feedback'][number][] = [];
    for (const row of result.rows) {
      if (!objectives.has(row.objectiveId)) {
        objectives.set(row.objectiveId, {
          id: row.objectiveId, objective: row.objective, successMeasure: row.successMeasure, reviewDate: row.reviewDate,
          authorPrincipalId: workerPrincipalId, recordedAt: new Date(row.objectiveRecordedAt),
        });
      }
      if (row.feedback !== null && row.feedbackDate !== null && row.feedbackAuthor !== null && row.feedbackRecordedAt !== null) {
        feedback.push({
          objectiveId: row.objectiveId, feedback: row.feedback, feedbackDate: row.feedbackDate,
          authorPrincipalId: row.feedbackAuthor, recordedAt: new Date(row.feedbackRecordedAt),
        });
      }
    }
    return { objectives: [...objectives.values()], feedback };
  }
}
