import { sql } from 'drizzle-orm';
import type { DatabaseTransaction } from '@wyatt/db';
import type { ExecutionContext } from '@wyatt/kernel';
import type {
  GrievanceMeetingCompanion, GrievanceMeetingCompanionRepository, InviteToGrievanceMeetingInput,
  RequestGrievanceMeetingCompanionInput, RespondToGrievanceMeetingCompanionInput,
} from '../application/grievance-meeting-companion.ts';

const matchingGrievance = sql`grievance.organization_id = meeting.organization_id AND grievance.id = meeting.grievance_id`;

export class PostgresGrievanceMeetingCompanionRepository implements GrievanceMeetingCompanionRepository {
  constructor(private readonly transaction: DatabaseTransaction) {}

  async invite(context: ExecutionContext, input: InviteToGrievanceMeetingInput) {
    const result = await this.transaction.execute<{ id: string }>(sql`
      INSERT INTO workforce.grievance_meetings (organization_id, grievance_id, starts_at, invited_at, policy_reference)
      SELECT organization_id, id, ${input.startsAt}, ${context.now}, ${input.policyReference}
      FROM workforce.employee_grievances
      WHERE organization_id = ${context.organizationId}::uuid AND id = ${input.grievanceId}::uuid
        AND contact_principal_id = ${context.principal.id} AND received_at <= ${context.now}
      RETURNING id
    `);
    return result.rows[0]?.id;
  }

  async request(context: ExecutionContext, input: RequestGrievanceMeetingCompanionInput) {
    const result = await this.transaction.execute(sql`
      UPDATE workforce.grievance_meetings meeting
        SET companion_name = ${input.companionName}, requested_at = ${context.now}
      FROM workforce.employee_grievances grievance
      WHERE ${matchingGrievance} AND meeting.organization_id = ${context.organizationId}::uuid
        AND meeting.id = ${input.meetingId}::uuid AND grievance.reporter_principal_id = ${context.principal.id}
        AND meeting.invited_at <= ${context.now} AND meeting.starts_at > ${context.now}
        AND meeting.requested_at IS NULL
      RETURNING meeting.id
    `);
    return result.rows.length > 0;
  }

  async respond(context: ExecutionContext, input: RespondToGrievanceMeetingCompanionInput) {
    const result = await this.transaction.execute(sql`
      UPDATE workforce.grievance_meetings meeting
        SET decision = ${input.decision}, response = ${input.response}, responded_at = ${context.now}
      FROM workforce.employee_grievances grievance
      WHERE ${matchingGrievance} AND meeting.organization_id = ${context.organizationId}::uuid
        AND meeting.id = ${input.meetingId}::uuid AND grievance.contact_principal_id = ${context.principal.id}
        AND meeting.requested_at <= ${context.now} AND meeting.starts_at > ${context.now}
        AND meeting.responded_at IS NULL
      RETURNING meeting.id
    `);
    return result.rows.length > 0;
  }

  async find(context: ExecutionContext, meetingId: string, canAssess: boolean) {
    const result = await this.transaction.execute<GrievanceMeetingCompanion>(sql`
      SELECT meeting.policy_reference AS "policyReference", meeting.starts_at AS "startsAt",
        CASE WHEN meeting.requested_at <= ${context.now} THEN meeting.companion_name END AS "companionName",
        CASE WHEN meeting.requested_at <= ${context.now} THEN meeting.requested_at END AS "requestedAt",
        CASE WHEN meeting.responded_at <= ${context.now} THEN meeting.decision END AS decision,
        CASE WHEN meeting.responded_at <= ${context.now} THEN meeting.response END AS response,
        CASE WHEN meeting.responded_at <= ${context.now} THEN meeting.responded_at END AS "respondedAt"
      FROM workforce.grievance_meetings meeting
      JOIN workforce.employee_grievances grievance ON ${matchingGrievance}
      WHERE meeting.organization_id = ${context.organizationId}::uuid AND meeting.id = ${meetingId}::uuid
        AND meeting.invited_at <= ${context.now} AND (grievance.reporter_principal_id = ${context.principal.id}
          OR (${canAssess} AND grievance.contact_principal_id = ${context.principal.id}))
    `);
    const row = result.rows[0];
    return row && {
      ...row, startsAt: new Date(row.startsAt), requestedAt: row.requestedAt && new Date(row.requestedAt),
      respondedAt: row.respondedAt && new Date(row.respondedAt),
    };
  }
}
