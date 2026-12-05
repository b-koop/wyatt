import { sql } from 'drizzle-orm';
import type { DatabaseTransaction } from '@wyatt/db';
import type { ExecutionContext } from '@wyatt/kernel';
import type { ConfigureWorkedShiftApprovalRouteInput, ReviewWorkedShiftInput, WorkedShiftApprovalRoute, WorkedShiftReview } from '../contracts.js';
import type { WorkedShiftApprovalRouteRepository, WorkedShiftReviewRepository } from '../application/worked-shift-review.js';

export class PostgresWorkedShiftReviewRepository implements WorkedShiftReviewRepository, WorkedShiftApprovalRouteRepository {
  constructor(private readonly transaction: DatabaseTransaction) {}

  async record(context: ExecutionContext, input: ReviewWorkedShiftInput): Promise<WorkedShiftReview | undefined> {
    const reason = input.decision === 'returned' ? input.reason : null;
    const result = await this.transaction.execute(sql`
      INSERT INTO timekeeping.worked_shift_reviews
        (organization_id, worked_shift_id, reviewer_principal_id, decision, reason, reviewed_at)
      SELECT organization_id, id, ${context.principal.id}, ${input.decision}, ${reason}, ${context.now}
      FROM timekeeping.worked_shifts
      WHERE organization_id = ${context.organizationId}::uuid AND id = ${input.workedShiftId}::uuid
        AND employee_principal_id <> ${context.principal.id}
      ON CONFLICT (organization_id, worked_shift_id) DO NOTHING
      RETURNING worked_shift_id
    `);
    if (!result.rows.length) return undefined;
    const review = { workedShiftId: input.workedShiftId, reviewedAt: context.now };
    return input.decision === 'returned'
      ? { ...review, decision: 'returned', reason: input.reason, nextAction: 'request_correction' }
      : { ...review, decision: 'approved' };
  }

  async getOwn(context: ExecutionContext, workedShiftId: string): Promise<WorkedShiftReview | undefined> {
    const result = await this.transaction.execute<{
      decision: WorkedShiftReview['decision'];
      reason: string | null;
      reviewed_at: Date;
    }>(sql`
      SELECT review.decision, review.reason, review.reviewed_at
      FROM timekeeping.worked_shift_reviews AS review
      JOIN timekeeping.worked_shifts AS shift
        ON shift.organization_id = review.organization_id AND shift.id = review.worked_shift_id
      WHERE review.organization_id = ${context.organizationId}::uuid
        AND review.worked_shift_id = ${workedShiftId}::uuid
        AND shift.employee_principal_id = ${context.principal.id}
    `);
    const row = result.rows[0];
    if (!row) return undefined;
    const reviewedAt = row.reviewed_at instanceof Date ? row.reviewed_at : new Date(row.reviewed_at);
    if (row.decision === 'returned' && row.reason !== null) {
      return { workedShiftId, reviewedAt, decision: 'returned', reason: row.reason, nextAction: 'request_correction' };
    }
    return { workedShiftId, reviewedAt, decision: 'approved' };
  }

  async configureRoute(context: ExecutionContext, input: ConfigureWorkedShiftApprovalRouteInput): Promise<boolean> {
    const result = await this.transaction.execute(sql`
      INSERT INTO timekeeping.worked_shift_approval_routes
        (organization_id, worked_shift_id, assigned_approver_principal_id, route_kind, target_principal_id, configured_by, configured_at)
      SELECT shift.organization_id, shift.id, ${input.assignedApproverPrincipalId}, ${input.route.kind},
        ${input.route.targetPrincipalId}, ${context.principal.id}, ${context.now}
      FROM timekeeping.worked_shifts shift
      WHERE shift.organization_id = ${context.organizationId}::uuid AND shift.id = ${input.workedShiftId}::uuid
        AND shift.employee_principal_id <> ${input.assignedApproverPrincipalId}
        AND shift.employee_principal_id <> ${input.route.targetPrincipalId}
        AND NOT EXISTS (
          SELECT 1 FROM timekeeping.worked_shift_reviews review
          WHERE review.organization_id = shift.organization_id AND review.worked_shift_id = shift.id
        )
      ON CONFLICT DO NOTHING
      RETURNING worked_shift_id
    `);
    return result.rows.length > 0;
  }

  async findPendingRoute(context: ExecutionContext, workedShiftId: string): Promise<WorkedShiftApprovalRoute | undefined> {
    const result = await this.transaction.execute<{
      assignedApproverPrincipalId: string;
      kind: WorkedShiftApprovalRoute['route']['kind'];
      targetPrincipalId: string;
      configuredAt: string;
    }>(sql`
      SELECT route.assigned_approver_principal_id AS "assignedApproverPrincipalId", route.route_kind AS kind,
        route.target_principal_id AS "targetPrincipalId", route.configured_at AS "configuredAt"
      FROM timekeeping.worked_shift_approval_routes route
      WHERE route.organization_id = ${context.organizationId}::uuid AND route.worked_shift_id = ${workedShiftId}::uuid
        AND NOT EXISTS (
          SELECT 1 FROM timekeeping.worked_shift_reviews review
          WHERE review.organization_id = route.organization_id AND review.worked_shift_id = route.worked_shift_id
        )
    `);
    const row = result.rows[0];
    return row && {
      workedShiftId,
      assignedApproverPrincipalId: row.assignedApproverPrincipalId,
      assignedApproverAvailability: 'unavailable',
      route: { kind: row.kind, targetPrincipalId: row.targetPrincipalId },
      status: 'pending',
      configuredAt: new Date(row.configuredAt),
    };
  }
}
