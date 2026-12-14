import { randomUUID } from 'node:crypto';
import { sql } from 'drizzle-orm';
import type { DatabaseTransaction } from '@wyatt/db';
import type { ExecutionContext } from '@wyatt/kernel';
import type { DecideTimeAwayRequestInput, SubmitTimeAwayRequestInput, TimeAwayRequest } from '../contracts.js';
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

  async decide(context: ExecutionContext, input: DecideTimeAwayRequestInput): Promise<boolean> {
    const result = await this.transaction.execute(sql`
      INSERT INTO timekeeping.time_away_decisions (organization_id, request_id, decision, reason, decided_by, decided_at)
      SELECT organization_id, id, ${input.decision}, ${input.reason ?? null}, ${context.principal.id}, ${context.now}
      FROM timekeeping.time_away_requests
      WHERE organization_id = ${context.organizationId}::uuid AND id = ${input.requestId}::uuid
        AND employee_principal_id <> ${context.principal.id} AND submitted_at <= ${context.now}
      ON CONFLICT DO NOTHING
      RETURNING request_id
    `);
    return result.rows.length > 0;
  }

  async findOwn(context: ExecutionContext, id: string): Promise<TimeAwayRequest | undefined> {
    const requests = await this.listOwnRequests(context, id);
    return requests[0];
  }

  async listOwn(context: ExecutionContext): Promise<readonly TimeAwayRequest[]> {
    return this.listOwnRequests(context);
  }

  async listPolicyReferences(context: ExecutionContext): Promise<readonly string[]> {
    const result = await this.transaction.execute<{ policyReference: string }>(sql`
      SELECT policy_reference AS "policyReference"
      FROM timekeeping.time_away_policies
      WHERE organization_id = ${context.organizationId}::uuid
      ORDER BY policy_reference
    `);
    return result.rows.map(({ policyReference }) => policyReference);
  }

  private async listOwnRequests(context: ExecutionContext, id?: string): Promise<readonly TimeAwayRequest[]> {
    const result = await this.transaction.execute<
      Omit<TimeAwayRequest, 'status' | 'submittedAt' | 'decidedAt' | 'decisionReason'> & {
        submittedAt: string;
        decision: 'approved' | 'declined' | null;
        decidedAt: string | null;
        reason: string | null;
      }
    >(sql`
      SELECT request.id, request.request_reference AS "requestReference", request.policy_reference AS "policyReference",
        to_char(request.start_date, 'YYYY-MM-DD') AS "startDate", to_char(request.end_date, 'YYYY-MM-DD') AS "endDate",
        request.submitted_at AS "submittedAt", decision.decision, decision.decided_at AS "decidedAt", decision.reason
      FROM timekeeping.time_away_requests request
      LEFT JOIN timekeeping.time_away_decisions decision
        ON decision.organization_id = request.organization_id AND decision.request_id = request.id
      WHERE request.organization_id = ${context.organizationId}::uuid
        AND request.employee_principal_id = ${context.principal.id}
        ${id === undefined ? sql.empty() : sql`AND request.id = ${id}::uuid`}
      ORDER BY request.submitted_at DESC, request.id
    `);
    return result.rows.map(({ submittedAt, decision, decidedAt, reason, ...request }) => ({
      ...request, status: decision ?? 'pending', submittedAt: new Date(submittedAt),
      ...(decidedAt ? { decidedAt: new Date(decidedAt) } : {}),
      ...(reason ? { decisionReason: reason } : {}),
    }));
  }
}
