import { sql } from 'drizzle-orm';
import type { DatabaseTransaction } from '@wyatt/db';
import type { ExecutionContext } from '@wyatt/kernel';
import {
  type CrossBorderWorkProposalInput, type CrossBorderWorkReviewRepository, type LocalWorkReviewQuestion, type RecordCrossBorderWorkApprovalInput, type WorkerMobilityFollowup, type RecordWorkerMobilityArrangementInput, type OverdueLocalWorkReview, type UpdateLocalWorkReviewHandoffInput,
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

  async record(context: ExecutionContext, input: CrossBorderWorkProposalInput, questions: readonly LocalWorkReviewQuestion[], supersedesId?: string, workerRequest?: { intakeOwnerPrincipalId: string }) {
    if (supersedesId && workerRequest) {
      const previous = await this.transaction.execute(sql`
        SELECT id FROM workforce.cross_border_work_proposals
        WHERE organization_id = ${context.organizationId}::uuid AND id = ${supersedesId}::uuid
          AND worker_principal_id = ${context.principal.id} AND recorded_at <= ${context.now}
          AND approval_recorded_at IS NULL
        FOR UPDATE
      `);
      if (!previous.rows.length) return undefined;
    }
    const predecessor = supersedesId && !workerRequest ? sql`
      AND EXISTS (
        SELECT 1 FROM workforce.cross_border_work_proposals previous
        WHERE previous.organization_id = ${context.organizationId}::uuid AND previous.id = ${supersedesId}::uuid
          AND previous.approval_recorded_at <= ${context.now}
          AND previous.facts->>'startsOn' > ${context.now.toISOString().slice(0, 10)}
      )` : sql.empty();
    const result = await this.transaction.execute<{ id: string }>(sql`
      WITH owners AS (
        SELECT owner.*, question.question
        FROM workforce.local_work_review_owners owner
        JOIN jsonb_to_recordset(${JSON.stringify(questions)}::jsonb) AS question(country text, topic text, question text)
          ON question.country = owner.country AND question.topic = owner.topic
        WHERE owner.organization_id = ${context.organizationId}::uuid AND owner.designated_at <= ${context.now}
      ), proposal AS (
        INSERT INTO workforce.cross_border_work_proposals (organization_id, facts, recorded_by, recorded_at, supersedes_id, worker_principal_id)
        SELECT ${context.organizationId}::uuid, ${JSON.stringify(input)}::jsonb, ${workerRequest?.intakeOwnerPrincipalId ?? context.principal.id}, ${context.now}, ${supersedesId ?? null}::uuid,
          ${workerRequest ? context.principal.id : null}
        WHERE (SELECT count(*) FROM owners) = ${questions.length} ${predecessor}
        ON CONFLICT (organization_id, supersedes_id) DO NOTHING
        RETURNING organization_id, id
      )
      INSERT INTO workforce.cross_border_work_review_tasks (organization_id, proposal_id, country, topic, reviewer_principal_id, question)
      SELECT proposal.organization_id, proposal.id, owners.country, owners.topic, owners.reviewer_principal_id, owners.question
      FROM proposal CROSS JOIN owners
      RETURNING proposal_id AS id
    `);
    return result.rows[0]?.id;
  }

  private accountLinks(organizationId: string, now: Date) {
    return sql`
      SELECT employee_principal_id AS principal_id, employee_profile_id::text AS worker_reference, 'employee' AS model
      FROM workforce.employee_profile_account_links WHERE organization_id = ${organizationId}::uuid AND linked_at <= ${now}
      UNION ALL
      SELECT contractor_principal_id, contractor_profile_id::text, 'contractor'
      FROM workforce.contractor_profile_account_links WHERE organization_id = ${organizationId}::uuid AND linked_at <= ${now}
    `;
  }

  async recordWorkerArrangement(context: ExecutionContext, input: RecordWorkerMobilityArrangementInput) {
    const result = await this.transaction.execute(sql`
      INSERT INTO workforce.worker_mobility_arrangements
        (organization_id, worker_principal_id, engagement_model, entity_reference, origin_country, intake_owner_principal_id, recorded_at)
      SELECT ${context.organizationId}::uuid, account.principal_id, account.model, ${input.entityReference},
        ${input.originCountry}, ${input.intakeOwnerPrincipalId}, ${context.now}
      FROM (${this.accountLinks(context.organizationId, context.now)}) account
      WHERE account.principal_id = ${input.workerPrincipalId} AND account.model = ${input.engagementModel}
      ON CONFLICT (organization_id, worker_principal_id) DO NOTHING
      RETURNING worker_principal_id
    `);
    return result.rows.length > 0;
  }

  async findOwnWorkerArrangement(context: ExecutionContext) {
    const result = await this.transaction.execute<Omit<RecordWorkerMobilityArrangementInput, 'workerPrincipalId'> & { workerReference: string }>(sql`
      SELECT account.worker_reference AS "workerReference", arrangement.engagement_model AS "engagementModel",
        arrangement.entity_reference AS "entityReference", arrangement.origin_country AS "originCountry",
        arrangement.intake_owner_principal_id AS "intakeOwnerPrincipalId"
      FROM workforce.worker_mobility_arrangements arrangement
      JOIN (${this.accountLinks(context.organizationId, context.now)}) account
        ON account.principal_id = arrangement.worker_principal_id AND account.model = arrangement.engagement_model
      WHERE arrangement.organization_id = ${context.organizationId}::uuid
        AND arrangement.worker_principal_id = ${context.principal.id} AND arrangement.recorded_at <= ${context.now}
    `);
    return result.rows[0];
  }

  async findOwnMobilityRequest(context: ExecutionContext, proposalId: string) {
    const result = await this.transaction.execute<{ facts: CrossBorderWorkProposalInput; approvalReference: string | null; reassessmentId: string | null }>(sql`
      SELECT proposal.facts,
        CASE WHEN proposal.approval_recorded_at <= ${context.now} THEN proposal.approval_reference END AS "approvalReference",
        (SELECT newer.id FROM workforce.cross_border_work_proposals newer
          WHERE newer.organization_id = proposal.organization_id AND newer.supersedes_id = proposal.id
            AND newer.recorded_at <= ${context.now}) AS "reassessmentId"
      FROM workforce.cross_border_work_proposals proposal
      WHERE proposal.organization_id = ${context.organizationId}::uuid AND proposal.id = ${proposalId}::uuid
        AND proposal.worker_principal_id = ${context.principal.id} AND proposal.recorded_at <= ${context.now}
    `);
    const row = result.rows[0];
    return row && {
      facts: row.facts, ...(row.approvalReference ? { approvalReference: row.approvalReference } : {}),
      ...(row.reassessmentId ? { reassessmentId: row.reassessmentId } : {}),
    };
  }

  async requestWorkerFollowup(context: ExecutionContext, proposalId: string) {
    await this.transaction.execute(sql`
      INSERT INTO workforce.worker_mobility_followups (organization_id, proposal_id, intake_owner_principal_id, requested_at)
      SELECT proposal.organization_id, proposal.id, proposal.recorded_by, ${context.now}
      FROM workforce.cross_border_work_proposals proposal
      WHERE proposal.organization_id = ${context.organizationId}::uuid AND proposal.id = ${proposalId}::uuid
        AND proposal.worker_principal_id = ${context.principal.id} AND proposal.recorded_at <= ${context.now}
        AND proposal.approval_recorded_at IS NULL
        AND NOT EXISTS (SELECT 1 FROM workforce.cross_border_work_proposals newer
          WHERE newer.organization_id = proposal.organization_id AND newer.supersedes_id = proposal.id)
      ON CONFLICT (organization_id, proposal_id) DO NOTHING
    `);
    const result = await this.transaction.execute<Omit<WorkerMobilityFollowup, 'requestedAt'> & { requestedAt: Date | string }>(sql`
      SELECT followup.proposal_id AS "proposalId", followup.intake_owner_principal_id AS "intakeOwnerPrincipalId",
        followup.requested_at AS "requestedAt"
      FROM workforce.worker_mobility_followups followup
      JOIN workforce.cross_border_work_proposals proposal
        ON proposal.organization_id = followup.organization_id AND proposal.id = followup.proposal_id
      WHERE followup.organization_id = ${context.organizationId}::uuid AND followup.proposal_id = ${proposalId}::uuid
        AND proposal.worker_principal_id = ${context.principal.id} AND followup.requested_at <= ${context.now}
    `);
    const row = result.rows[0];
    return row && { ...row, requestedAt: new Date(row.requestedAt) };
  }

  async listWorkerFollowups(context: ExecutionContext) {
    const result = await this.transaction.execute<Omit<WorkerMobilityFollowup, 'requestedAt'> & { requestedAt: Date | string }>(sql`
      SELECT proposal_id AS "proposalId", intake_owner_principal_id AS "intakeOwnerPrincipalId", requested_at AS "requestedAt"
      FROM workforce.worker_mobility_followups
      WHERE organization_id = ${context.organizationId}::uuid AND intake_owner_principal_id = ${context.principal.id}
        AND requested_at <= ${context.now}
      ORDER BY requested_at, proposal_id
    `);
    return result.rows.map(row => ({ ...row, requestedAt: new Date(row.requestedAt) }));
  }

  async updateHandoff(context: ExecutionContext, input: UpdateLocalWorkReviewHandoffInput) {
    const owner = input.action === 'respond' ? sql.empty() : sql`AND recorded_by = ${context.principal.id}`;
    const proposal = await this.transaction.execute(sql`
      SELECT id FROM workforce.cross_border_work_proposals
      WHERE organization_id = ${context.organizationId}::uuid AND id = ${input.proposalId}::uuid
        AND recorded_at <= ${context.now} AND approval_recorded_at IS NULL ${owner}
      FOR UPDATE
    `);
    if (!proposal.rows.length || await this.hasSuccessor(context, input.proposalId)) return false;

    let changes;
    let eligibility;
    if (input.action === 'respond') {
      changes = sql`response = ${input.response}, responded_at = ${context.now}`;
      eligibility = sql`task.reviewer_principal_id = ${context.principal.id}`;
    } else if (input.action === 'schedule') {
      changes = sql`response_due_at = ${input.responseDueAt}`;
      eligibility = sql`task.response_due_at IS NULL`;
    } else {
      changes = sql`reviewer_principal_id = ${input.reviewerPrincipalId}, response_due_at = ${input.responseDueAt}`;
      eligibility = sql`task.response_due_at <= ${context.now} AND task.reviewer_principal_id <> ${input.reviewerPrincipalId}
        AND EXISTS (
          SELECT 1 FROM workforce.local_work_review_owners owner
          WHERE owner.organization_id = task.organization_id AND owner.country = task.country AND owner.topic = task.topic
            AND owner.reviewer_principal_id = ${input.reviewerPrincipalId} AND owner.designated_at <= ${context.now}
        )`;
    }
    const result = await this.transaction.execute(sql`
      UPDATE workforce.cross_border_work_review_tasks task SET ${changes}
      WHERE task.organization_id = ${context.organizationId}::uuid AND task.proposal_id = ${input.proposalId}::uuid
        AND task.country = ${input.country} AND task.topic = ${input.topic}
        AND task.responded_at IS NULL AND ${eligibility}
      RETURNING task.proposal_id
    `);
    return result.rows.length > 0;
  }

  async listOverdueHandoffs(context: ExecutionContext) {
    const result = await this.transaction.execute<Omit<OverdueLocalWorkReview, 'responseDueAt'> & { responseDueAt: Date | string }>(sql`
      SELECT task.proposal_id AS "proposalId", task.country, task.topic,
        task.reviewer_principal_id AS "reviewerPrincipalId", task.response_due_at AS "responseDueAt"
      FROM workforce.cross_border_work_review_tasks task
      JOIN workforce.cross_border_work_proposals proposal
        ON proposal.organization_id = task.organization_id AND proposal.id = task.proposal_id
      WHERE proposal.organization_id = ${context.organizationId}::uuid AND proposal.recorded_by = ${context.principal.id}
        AND proposal.recorded_at <= ${context.now}
        AND (proposal.approval_recorded_at IS NULL OR proposal.approval_recorded_at > ${context.now})
        AND NOT EXISTS (SELECT 1 FROM workforce.cross_border_work_proposals newer
          WHERE newer.organization_id = proposal.organization_id AND newer.supersedes_id = proposal.id
            AND newer.recorded_at <= ${context.now})
        AND task.response_due_at <= ${context.now} AND (task.responded_at IS NULL OR task.responded_at > ${context.now})
      ORDER BY task.response_due_at, task.proposal_id, task.country, task.topic
    `);
    return result.rows.map(row => ({ ...row, responseDueAt: new Date(row.responseDueAt) }));
  }

  private async hasSuccessor(context: ExecutionContext, proposalId: string) {
    const result = await this.transaction.execute(sql`
      SELECT id FROM workforce.cross_border_work_proposals
      WHERE organization_id = ${context.organizationId}::uuid AND supersedes_id = ${proposalId}::uuid
    `);
    return result.rows.length > 0;
  }

  async recordApproval(context: ExecutionContext, input: RecordCrossBorderWorkApprovalInput) {
    const proposal = await this.transaction.execute(sql`
      SELECT id FROM workforce.cross_border_work_proposals
      WHERE organization_id = ${context.organizationId}::uuid AND id = ${input.proposalId}::uuid
        AND recorded_at <= ${context.now} AND approval_recorded_at IS NULL
      FOR UPDATE
    `);
    if (!proposal.rows.length || await this.hasSuccessor(context, input.proposalId)) return false;
    const result = await this.transaction.execute(sql`
      UPDATE workforce.cross_border_work_proposals
      SET approval_reference = ${input.approvalReference}, approval_recorded_at = ${context.now}, approval_recorded_by = ${context.principal.id}
      WHERE organization_id = ${context.organizationId}::uuid AND id = ${input.proposalId}::uuid
        AND recorded_at <= ${context.now} AND approval_recorded_at IS NULL
        AND facts->>'entityReference' IS NOT NULL AND facts->>'engagementModel' IS NOT NULL
      RETURNING id
    `);
    return result.rows.length > 0;
  }

  async find(context: ExecutionContext, proposalId: string, intakeAccess: boolean) {
    const result = await this.transaction.execute<{ facts: CrossBorderWorkProposalInput; tasks: LocalWorkReviewTask[]; approvalReference: string | null; supersedesId: string | null; reassessmentId: string | null }>(sql`
      SELECT proposal.facts, proposal.supersedes_id AS "supersedesId",
        CASE WHEN proposal.approval_recorded_at <= ${context.now} THEN proposal.approval_reference END AS "approvalReference",
        (SELECT newer.id FROM workforce.cross_border_work_proposals newer
          WHERE newer.organization_id = proposal.organization_id AND newer.supersedes_id = proposal.id
            AND newer.recorded_at <= ${context.now}) AS "reassessmentId",
        jsonb_agg(jsonb_build_object('country', task.country, 'topic', task.topic,
          'reviewerPrincipalId', task.reviewer_principal_id, 'question', task.question)
          || CASE WHEN task.responded_at <= ${context.now} THEN jsonb_build_object('response', task.response)
            ELSE '{}'::jsonb END ORDER BY task.country, task.topic) AS tasks
      FROM workforce.cross_border_work_proposals proposal
      JOIN workforce.cross_border_work_review_tasks task
        ON proposal.organization_id = task.organization_id AND proposal.id = task.proposal_id
      WHERE proposal.organization_id = ${context.organizationId}::uuid AND proposal.id = ${proposalId}::uuid
        AND proposal.recorded_at <= ${context.now} AND (${intakeAccess} OR task.reviewer_principal_id = ${context.principal.id})
      GROUP BY proposal.organization_id, proposal.id
    `);
    const row = result.rows[0];
    if (!row) return undefined;
    const { facts, tasks, approvalReference, supersedesId, reassessmentId } = row;
    return {
      facts, tasks, ...(approvalReference ? { approvalReference } : {}),
      ...(supersedesId ? { supersedesId } : {}), ...(reassessmentId ? { reassessmentId } : {}),
    };
  }
}
