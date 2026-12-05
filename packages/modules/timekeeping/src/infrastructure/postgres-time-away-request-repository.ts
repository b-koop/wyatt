import { randomUUID } from 'node:crypto';
import { sql } from 'drizzle-orm';
import type { DatabaseTransaction } from '@wyatt/db';
import type { ExecutionContext } from '@wyatt/kernel';
import type { SubmitTimeAwayRequestInput, TimeAwayRequest } from '../contracts.js';
import type { TimeAwayRequestRepository } from '../application/time-away-request.js';

export class PostgresTimeAwayRequestRepository implements TimeAwayRequestRepository {
  constructor(private readonly transaction: DatabaseTransaction) {}

  async registerPolicy(context: ExecutionContext, policyReference: string): Promise<boolean> {
    const result = await this.transaction.execute(sql`
      INSERT INTO timekeeping.time_away_policies (organization_id, policy_reference, configured_by, configured_at)
      VALUES (${context.organizationId}::uuid, ${policyReference}, ${context.principal.id}, ${context.now})
      ON CONFLICT DO NOTHING
      RETURNING policy_reference
    `);
    return result.rows.length > 0;
  }

  async submit(context: ExecutionContext, input: SubmitTimeAwayRequestInput): Promise<string | undefined> {
    const id = randomUUID();
    const result = await this.transaction.execute(sql`
      INSERT INTO timekeeping.time_away_requests
        (organization_id, id, employee_principal_id, request_reference, policy_reference, start_date, end_date, submitted_at)
      SELECT organization_id, ${id}::uuid, ${context.principal.id}, ${input.requestReference}, policy_reference,
        ${input.startDate}::date, ${input.endDate}::date, ${context.now}
      FROM timekeeping.time_away_policies
      WHERE organization_id = ${context.organizationId}::uuid AND policy_reference = ${input.policyReference}
      ON CONFLICT DO NOTHING
      RETURNING id
    `);
    return result.rows.length ? id : undefined;
  }

  async findOwn(context: ExecutionContext, id: string): Promise<TimeAwayRequest | undefined> {
    const result = await this.transaction.execute<Omit<TimeAwayRequest, 'status' | 'submittedAt'> & { submittedAt: string }>(sql`
      SELECT id, request_reference AS "requestReference", policy_reference AS "policyReference",
        to_char(start_date, 'YYYY-MM-DD') AS "startDate", to_char(end_date, 'YYYY-MM-DD') AS "endDate",
        submitted_at AS "submittedAt"
      FROM timekeeping.time_away_requests
      WHERE organization_id = ${context.organizationId}::uuid AND id = ${id}::uuid
        AND employee_principal_id = ${context.principal.id}
    `);
    const row = result.rows[0];
    return row && { ...row, status: 'pending', submittedAt: new Date(row.submittedAt) };
  }
}
