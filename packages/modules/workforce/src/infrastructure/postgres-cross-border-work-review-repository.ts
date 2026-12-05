import { sql } from 'drizzle-orm';
import type { DatabaseTransaction } from '@wyatt/db';
import type { ExecutionContext } from '@wyatt/kernel';
import {
  type CrossBorderWorkProposalInput, type CrossBorderWorkReviewRepository, type LocalWorkReviewQuestion,
  type DesignateLocalWorkReviewOwnerInput, type LocalWorkReviewTask,
} from '../application/cross-border-work-review.ts';

export class PostgresCrossBorderWorkReviewRepository implements CrossBorderWorkReviewRepository {
  constructor(private readonly transaction: DatabaseTransaction) {}

  async designate(context: ExecutionContext, input: DesignateLocalWorkReviewOwnerInput) {
    const result = await this.transaction.execute(sql`
      INSERT INTO workforce.local_work_review_owners (organization_id, country, topic, reviewer_principal_id, designated_at)
      VALUES (${context.organizationId}::uuid, ${input.country}, ${input.topic}, ${input.reviewerPrincipalId}, ${context.now})
      ON CONFLICT (organization_id, country, topic) DO UPDATE
      SET reviewer_principal_id = excluded.reviewer_principal_id, designated_at = excluded.designated_at
      WHERE workforce.local_work_review_owners.designated_at <= excluded.designated_at
      RETURNING country
    `);
    return result.rows.length > 0;
  }

  async record(context: ExecutionContext, input: CrossBorderWorkProposalInput, questions: readonly LocalWorkReviewQuestion[]) {
    const result = await this.transaction.execute<{ id: string }>(sql`
      WITH owners AS (
        SELECT owner.*, question.question
        FROM workforce.local_work_review_owners owner
        JOIN jsonb_to_recordset(${JSON.stringify(questions)}::jsonb) AS question(country text, topic text, question text)
          ON question.country = owner.country AND question.topic = owner.topic
        WHERE owner.organization_id = ${context.organizationId}::uuid AND owner.designated_at <= ${context.now}
      ), proposal AS (
        INSERT INTO workforce.cross_border_work_proposals (organization_id, facts, recorded_by, recorded_at)
        SELECT ${context.organizationId}::uuid, ${JSON.stringify(input)}::jsonb, ${context.principal.id}, ${context.now}
        WHERE (SELECT count(*) FROM owners) = ${questions.length}
        RETURNING organization_id, id
      )
      INSERT INTO workforce.cross_border_work_review_tasks (organization_id, proposal_id, country, topic, reviewer_principal_id, question)
      SELECT proposal.organization_id, proposal.id, owners.country, owners.topic, owners.reviewer_principal_id, owners.question
      FROM proposal CROSS JOIN owners
      RETURNING proposal_id AS id
    `);
    return result.rows[0]?.id;
  }

  async find(context: ExecutionContext, proposalId: string, intakeAccess: boolean) {
    const result = await this.transaction.execute<{ facts: CrossBorderWorkProposalInput; tasks: LocalWorkReviewTask[] }>(sql`
      SELECT proposal.facts,
        jsonb_agg(jsonb_build_object('country', task.country, 'topic', task.topic,
          'reviewerPrincipalId', task.reviewer_principal_id, 'question', task.question) ORDER BY task.country, task.topic) AS tasks
      FROM workforce.cross_border_work_proposals proposal
      JOIN workforce.cross_border_work_review_tasks task
        ON proposal.organization_id = task.organization_id AND proposal.id = task.proposal_id
      WHERE proposal.organization_id = ${context.organizationId}::uuid AND proposal.id = ${proposalId}::uuid
        AND proposal.recorded_at <= ${context.now} AND (${intakeAccess} OR task.reviewer_principal_id = ${context.principal.id})
      GROUP BY proposal.organization_id, proposal.id
    `);
    return result.rows[0];
  }
}
