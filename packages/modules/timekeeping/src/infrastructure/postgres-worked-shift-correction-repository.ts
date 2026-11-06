import { randomUUID } from 'node:crypto';
import { sql } from 'drizzle-orm';
import type { DatabaseTransaction } from '@wyatt/db';
import type { OrganizationId, PrincipalId } from '@wyatt/kernel';
import type {
  OwnWorkedShiftCorrection,
  ProposedWorkedShift,
  WorkedShiftCorrectionEventType,
  WorkedShiftCorrectionStatus,
} from '../contracts.js';
import type {
  ApproveWorkedShiftCorrectionOutcome,
  DeclineWorkedShiftCorrectionOutcome,
  CreateWorkedShiftCorrectionOutcome,
  WorkedShiftCorrectionRepository,
} from '../application/ports.js';

type CorrectionDecisionOutcome =
  | { readonly kind: 'decided'; readonly correction: OwnWorkedShiftCorrection }
  | { readonly kind: 'not_found' }
  | { readonly kind: 'conflict' }
  | { readonly kind: 'forbidden' };

type CorrectionDecision =
  | { readonly eventType: 'approved'; readonly reason: null; readonly recordedAt: Date }
  | { readonly eventType: 'declined'; readonly reason: string; readonly recordedAt: Date };

export class PostgresWorkedShiftCorrectionRepository implements WorkedShiftCorrectionRepository {
  constructor(private readonly transaction: DatabaseTransaction) {}

  async createRequest(
    organizationId: OrganizationId,
    employeePrincipalId: PrincipalId,
    workedShiftId: string,
    proposedShift: ProposedWorkedShift,
    reason: string,
    requestedAt: Date,
  ): Promise<CreateWorkedShiftCorrectionOutcome> {
    await this.transaction.execute(sql`
      SELECT pg_advisory_xact_lock(hashtextextended(
        jsonb_build_array(${organizationId}::text, ${workedShiftId}::text)::text,
        0
      ))
    `);

    const originalResult = await this.transaction.execute(sql`
      SELECT id, started_at, ended_at, unpaid_break_minutes, status, recorded_at
      FROM timekeeping.worked_shifts
      WHERE organization_id = ${organizationId}::uuid
        AND id = ${workedShiftId}::uuid
        AND employee_principal_id = ${employeePrincipalId}
        AND status = 'submitted'
    `);
    if (!originalResult.rows[0]) return { kind: 'not_found' };

    const existingResult = await this.transaction.execute(sql`
      SELECT correction_request_id
      FROM timekeeping.worked_shift_correction_history
      WHERE organization_id = ${organizationId}::uuid
        AND worked_shift_id = ${workedShiftId}::uuid
      LIMIT 1
    `);
    if (existingResult.rows[0]) return { kind: 'conflict' };

    const correctionRequestId = randomUUID();
    await this.transaction.execute(sql`
      INSERT INTO timekeeping.worked_shift_correction_history (
        organization_id, correction_request_id, event_id, worked_shift_id, event_sequence,
        employee_principal_id, actor_principal_id, event_type, status,
        proposed_started_at, proposed_ended_at, proposed_unpaid_break_minutes, reason, recorded_at
      ) VALUES (
        ${organizationId}::uuid, ${correctionRequestId}::uuid, ${randomUUID()}::uuid,
        ${workedShiftId}::uuid, 1, ${employeePrincipalId}, ${employeePrincipalId},
        'requested', 'pending', ${proposedShift.startedAt}, ${proposedShift.endedAt},
        ${proposedShift.unpaidBreakMinutes}, ${reason}, ${requestedAt}
      )
    `);

    const correction = await this.findOwnCorrection(organizationId, employeePrincipalId, correctionRequestId);
    if (!correction) throw new Error('Created time correction request was not returned by PostgreSQL');
    return { kind: 'created', correction };
  }

  async findOwnCorrection(
    organizationId: OrganizationId,
    employeePrincipalId: PrincipalId,
    correctionRequestId: string,
  ): Promise<OwnWorkedShiftCorrection | undefined> {
    return this.findCorrection(organizationId, correctionRequestId, employeePrincipalId);
  }

  async findPendingCorrection(
    organizationId: OrganizationId,
    correctionRequestId: string,
  ): Promise<OwnWorkedShiftCorrection | undefined> {
    const correction = await this.findCorrection(organizationId, correctionRequestId);
    return correction?.status === 'pending' ? correction : undefined;
  }

  async approveCorrection(
    organizationId: OrganizationId,
    reviewerPrincipalId: PrincipalId,
    correctionRequestId: string,
    approvedAt: Date,
  ): Promise<ApproveWorkedShiftCorrectionOutcome> {
    const outcome = await this.recordCorrectionDecision(
      organizationId,
      reviewerPrincipalId,
      correctionRequestId,
      { eventType: 'approved', reason: null, recordedAt: approvedAt },
    );
    if (outcome.kind === 'decided') return { kind: 'approved', correction: outcome.correction };
    return outcome;
  }

  async declineCorrection(
    organizationId: OrganizationId,
    reviewerPrincipalId: PrincipalId,
    correctionRequestId: string,
    reason: string,
    declinedAt: Date,
  ): Promise<DeclineWorkedShiftCorrectionOutcome> {
    const outcome = await this.recordCorrectionDecision(
      organizationId,
      reviewerPrincipalId,
      correctionRequestId,
      { eventType: 'declined', reason, recordedAt: declinedAt },
    );
    if (outcome.kind === 'decided') return { kind: 'declined', correction: outcome.correction };
    return outcome;
  }

  private async recordCorrectionDecision(
    organizationId: OrganizationId,
    reviewerPrincipalId: PrincipalId,
    correctionRequestId: string,
    decision: CorrectionDecision,
  ): Promise<CorrectionDecisionOutcome> {
    await this.transaction.execute(sql`
      SELECT pg_advisory_xact_lock(hashtextextended(
        jsonb_build_array(${organizationId}::text, ${correctionRequestId}::text)::text,
        0
      ))
    `);

    const result = await this.transaction.execute(sql`
      SELECT event_sequence, worked_shift_id, employee_principal_id, status,
        proposed_started_at, proposed_ended_at, proposed_unpaid_break_minutes
      FROM timekeeping.worked_shift_correction_history
      WHERE organization_id = ${organizationId}::uuid
        AND correction_request_id = ${correctionRequestId}::uuid
      ORDER BY event_sequence DESC
      LIMIT 1
    `);
    const latest = result.rows[0] as Record<string, unknown> | undefined;
    if (!latest) return { kind: 'not_found' };
    if (String(latest.employee_principal_id) === reviewerPrincipalId) return { kind: 'forbidden' };
    if (String(latest.status) !== 'pending') return { kind: 'conflict' };

    await this.transaction.execute(sql`
      INSERT INTO timekeeping.worked_shift_correction_history (
        organization_id, correction_request_id, event_id, worked_shift_id, event_sequence,
        employee_principal_id, actor_principal_id, event_type, status,
        proposed_started_at, proposed_ended_at, proposed_unpaid_break_minutes, reason, recorded_at
      ) VALUES (
        ${organizationId}::uuid, ${correctionRequestId}::uuid, ${randomUUID()}::uuid,
        ${String(latest.worked_shift_id)}::uuid, ${Number(latest.event_sequence) + 1},
        ${String(latest.employee_principal_id)}, ${reviewerPrincipalId},
        ${decision.eventType}, ${decision.eventType}, ${String(latest.proposed_started_at)},
        ${String(latest.proposed_ended_at)}, ${Number(latest.proposed_unpaid_break_minutes)},
        ${decision.reason}, ${decision.recordedAt}
      )
    `);

    const correction = await this.findCorrection(organizationId, correctionRequestId);
    if (!correction) throw new Error('Decided time correction was not returned by PostgreSQL');
    return { kind: 'decided', correction };
  }

  private async findCorrection(
    organizationId: OrganizationId,
    correctionRequestId: string,
    employeePrincipalId?: PrincipalId,
  ): Promise<OwnWorkedShiftCorrection | undefined> {
    const employeeFilter = employeePrincipalId === undefined
      ? sql``
      : sql`AND h.employee_principal_id = ${employeePrincipalId}`;
    const result = await this.transaction.execute(sql`
      SELECT h.correction_request_id, h.worked_shift_id, h.event_id, h.event_type, h.status,
        h.proposed_started_at, h.proposed_ended_at, h.proposed_unpaid_break_minutes,
        h.reason, h.recorded_at,
        w.started_at AS submitted_started_at, w.ended_at AS submitted_ended_at,
        w.unpaid_break_minutes AS submitted_unpaid_break_minutes,
        w.status AS submitted_status, w.recorded_at AS submitted_recorded_at
      FROM timekeeping.worked_shift_correction_history h
      JOIN timekeeping.worked_shifts w
        ON w.organization_id = h.organization_id AND w.id = h.worked_shift_id
      WHERE h.organization_id = ${organizationId}::uuid
        ${employeeFilter}
        AND h.correction_request_id = ${correctionRequestId}::uuid
      ORDER BY h.event_sequence
    `);
    if (result.rows.length === 0) return undefined;

    const first = result.rows[0]!;
    const requested = result.rows.find((row) => String(row.event_type) === 'requested') ?? first;
    const latest = result.rows[result.rows.length - 1]!;
    const dateValue = (value: unknown): Date => value instanceof Date ? value : new Date(String(value));
    return {
      id: String(first.correction_request_id),
      workedShiftId: String(first.worked_shift_id),
      submittedShift: {
        startedAt: String(first.submitted_started_at),
        endedAt: String(first.submitted_ended_at),
        unpaidBreakMinutes: Number(first.submitted_unpaid_break_minutes),
        status: 'submitted',
        recordedAt: dateValue(first.submitted_recorded_at),
      },
      proposedShift: {
        startedAt: String(latest.proposed_started_at),
        endedAt: String(latest.proposed_ended_at),
        unpaidBreakMinutes: Number(latest.proposed_unpaid_break_minutes),
      },
      status: String(latest.status) as WorkedShiftCorrectionStatus,
      reason: String(requested.reason),
      requestedAt: dateValue(requested.recorded_at),
      decisionHistory: result.rows.map((row) => ({
        eventId: String(row.event_id),
        eventType: String(row.event_type) as WorkedShiftCorrectionEventType,
        status: String(row.status) as WorkedShiftCorrectionStatus,
        proposedShift: {
          startedAt: String(row.proposed_started_at),
          endedAt: String(row.proposed_ended_at),
          unpaidBreakMinutes: Number(row.proposed_unpaid_break_minutes),
        },
        ...(row.reason == null ? {} : { reason: String(row.reason) }),
        recordedAt: dateValue(row.recorded_at),
      })),
    };
  }
}
