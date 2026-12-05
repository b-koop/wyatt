import { sql } from 'drizzle-orm';
import type { DatabaseTransaction } from '@wyatt/db';
import type { ExecutionContext } from '@wyatt/kernel';
import type {
  RequestWorkforceReportAccessInput, WorkforceReportAccessDecision,
  WorkforceReportAccessRepository, WorkforceReportAssignmentDetail,
} from '../application/workforce-report-access.ts';

function scope(context: ExecutionContext, requestId: string) {
  return sql`request.organization_id = ${context.organizationId}::uuid
    AND request.id = ${requestId}::uuid AND request.requested_at <= ${context.now}`;
}

export class PostgresWorkforceReportAccessRepository implements WorkforceReportAccessRepository {
  constructor(private readonly transaction: DatabaseTransaction) {}

  async request(context: ExecutionContext, input: RequestWorkforceReportAccessInput, canReadDetail: boolean) {
    const inserted = await this.transaction.execute(sql`
      INSERT INTO workforce.report_access_requests
        (organization_id, id, profile_id, purpose, requested_by, requested_at, requester_had_detail_permission)
      VALUES (${context.organizationId}::uuid, ${input.requestId}::uuid, ${input.profileId}::uuid,
        ${input.purpose}, ${context.principal.id}, ${context.now}, ${canReadDetail})
      ON CONFLICT (organization_id, id) DO NOTHING RETURNING id
    `);
    if (inserted.rows.length) return true;
    const existing = await this.transaction.execute(sql`
      SELECT 1 FROM workforce.report_access_requests request
      WHERE ${scope(context, input.requestId)} AND requested_by = ${context.principal.id}
        AND profile_id = ${input.profileId}::uuid AND purpose = ${input.purpose}
        AND requester_had_detail_permission = ${canReadDetail}
    `);
    return existing.rows.length > 0;
  }

  async decide(context: ExecutionContext, requestId: string) {
    await this.transaction.execute(sql`
      UPDATE workforce.report_access_requests request
      SET reviewed_by = ${context.principal.id}, reviewed_at = ${context.now},
          outcome = CASE WHEN requester_had_detail_permission AND purpose = 'assignment_review'
            AND EXISTS (SELECT 1 FROM workforce.employee_profiles profile
              WHERE profile.organization_id = request.organization_id AND profile.id = request.profile_id)
            THEN 'granted' ELSE 'denied' END
      WHERE ${scope(context, requestId)} AND requested_by <> ${context.principal.id} AND outcome IS NULL
    `);
  }

  async getDecision(context: ExecutionContext, requestId: string) {
    const result = await this.transaction.execute<WorkforceReportAccessDecision>(sql`
      SELECT id AS "requestId", profile_id AS "profileId", purpose, outcome,
        requested_by AS "requesterId", requester_had_detail_permission AS "requesterHadDetailPermission",
        reviewed_by AS "reviewedBy", reviewed_at AS "reviewedAt"
      FROM workforce.report_access_requests request
      WHERE ${scope(context, requestId)} AND reviewed_at <= ${context.now}
    `);
    const decision = result.rows[0];
    return decision && { ...decision, reviewedAt: new Date(decision.reviewedAt) };
  }

  async readDetail(context: ExecutionContext, requestId: string) {
    const result = await this.transaction.execute<WorkforceReportAssignmentDetail>(sql`
      SELECT profile.job_title AS "jobTitle", profile.work_location AS "workLocation"
      FROM workforce.report_access_requests request
      JOIN workforce.employee_profiles profile
        ON profile.organization_id = request.organization_id AND profile.id = request.profile_id
      WHERE ${scope(context, requestId)} AND request.requested_by = ${context.principal.id}
        AND request.outcome = 'granted' AND request.reviewed_at <= ${context.now}
    `);
    return result.rows[0];
  }
}
