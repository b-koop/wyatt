import { sql } from 'drizzle-orm';
import type { DatabaseTransaction } from '@wyatt/db';
import type { ExecutionContext } from '@wyatt/kernel';
import type {
  ContractorTimeCorrection, ContractorTimeRepository, DecideContractorTimeCorrectionInput,
  RegisterContractorTimeEngagementInput, RequestContractorTimeCorrectionInput, SubmitContractorTimeInput,
} from '../application/contractor-time.ts';

export class PostgresContractorTimeRepository implements ContractorTimeRepository {
  constructor(private readonly transaction: DatabaseTransaction) {}

  async register(context: ExecutionContext, input: RegisterContractorTimeEngagementInput): Promise<string> {
    const result = await this.transaction.execute<{ id: string }>(sql`
      INSERT INTO timekeeping.contractor_time_engagements
        (organization_id, contractor_principal_id, reviewer_principal_id, starts_on, ends_on)
      VALUES (${context.organizationId}::uuid, ${input.contractorPrincipalId}, ${input.reviewerPrincipalId},
        ${input.startsOn}::date, ${input.endsOn}::date)
      RETURNING id
    `);
    return result.rows[0].id;
  }

  async submit(context: ExecutionContext, input: SubmitContractorTimeInput): Promise<boolean> {
    const result = await this.transaction.execute(sql`
      INSERT INTO timekeeping.contractor_time_records (organization_id, engagement_id, work_date, minutes, submitted_at)
      SELECT organization_id, id, ${input.workDate}::date, ${input.minutes}, ${context.now}
      FROM timekeeping.contractor_time_engagements
      WHERE ${this.eligibleWorkDate(context, input)}
      ON CONFLICT DO NOTHING
      RETURNING engagement_id
    `);
    return result.rows.length > 0;
  }

  async requestCorrection(context: ExecutionContext, input: RequestContractorTimeCorrectionInput): Promise<string | undefined> {
    const result = await this.transaction.execute<{ id: string }>(sql`
      INSERT INTO timekeeping.contractor_time_corrections
        (organization_id, engagement_id, work_date, proposed_minutes, reason, requested_at)
      SELECT organization_id, id, ${input.workDate}::date, ${input.minutes}, ${input.reason}, ${context.now}
      FROM timekeeping.contractor_time_engagements
      WHERE ${this.eligibleWorkDate(context, input)}
      ON CONFLICT DO NOTHING
      RETURNING id
    `);
    return result.rows[0]?.id;
  }

  async decideCorrection(context: ExecutionContext, input: DecideContractorTimeCorrectionInput): Promise<boolean> {
    const result = await this.transaction.execute(sql`
      INSERT INTO timekeeping.contractor_time_correction_decisions
        (organization_id, correction_id, outcome, reason, decided_at, decided_by)
      SELECT correction.organization_id, correction.id, ${input.outcome}, ${input.reason}, ${context.now}, ${context.principal.id}
      FROM timekeeping.contractor_time_corrections correction
      JOIN timekeeping.contractor_time_engagements engagement
        ON engagement.organization_id = correction.organization_id AND engagement.id = correction.engagement_id
      WHERE correction.organization_id = ${context.organizationId}::uuid AND correction.id = ${input.correctionId}::uuid
        AND engagement.reviewer_principal_id = ${context.principal.id} AND correction.requested_at <= ${context.now}
      ON CONFLICT DO NOTHING
      RETURNING correction_id
    `);
    return result.rows.length > 0;
  }

  async findOwnCorrection(context: ExecutionContext, correctionId: string): Promise<ContractorTimeCorrection | undefined> {
    const result = await this.transaction.execute<{
      engagementId: string; workDate: string; minutes: number; reason: string;
      outcome: DecideContractorTimeCorrectionInput['outcome'] | null; decisionReason: string | null;
    }>(sql`
      SELECT correction.engagement_id AS "engagementId", correction.work_date::text AS "workDate",
        correction.proposed_minutes AS minutes, correction.reason, decision.outcome, decision.reason AS "decisionReason"
      FROM timekeeping.contractor_time_corrections correction
      JOIN timekeeping.contractor_time_engagements engagement
        ON engagement.organization_id = correction.organization_id AND engagement.id = correction.engagement_id
      LEFT JOIN timekeeping.contractor_time_correction_decisions decision
        ON decision.organization_id = correction.organization_id AND decision.correction_id = correction.id
      WHERE correction.organization_id = ${context.organizationId}::uuid AND correction.id = ${correctionId}::uuid
        AND engagement.contractor_principal_id = ${context.principal.id}
    `);
    if (!result.rows[0]) return undefined;
    const { outcome, decisionReason, ...record } = result.rows[0];
    return outcome && decisionReason !== null
      ? { ...record, correctionId, status: outcome, decisionReason }
      : { ...record, correctionId, status: 'pending' };
  }

  private eligibleWorkDate(context: ExecutionContext, input: SubmitContractorTimeInput) {
    return sql`organization_id = ${context.organizationId}::uuid AND id = ${input.engagementId}::uuid
      AND contractor_principal_id = ${context.principal.id}
      AND ${input.workDate}::date BETWEEN starts_on AND ends_on
      AND ${input.workDate}::date <= ${context.now.toISOString().slice(0, 10)}::date`;
  }
}
