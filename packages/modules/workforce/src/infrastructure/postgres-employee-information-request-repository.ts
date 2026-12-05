import { sql } from 'drizzle-orm';
import type { DatabaseTransaction } from '@wyatt/db';
import type { ExecutionContext } from '@wyatt/kernel';
import type {
  DecideEmployeeInformationRequestInput,
  EmployeeInformationRequestRepository,
  PendingEmployeeInformationRequest,
} from '../application/employee-information-request.ts';

export class PostgresEmployeeInformationRequestRepository implements EmployeeInformationRequestRepository {
  constructor(private readonly transaction: DatabaseTransaction) {}

  async submit(context: ExecutionContext, requestedInformation: string): Promise<string | undefined> {
    const result = await this.transaction.execute<{ id: string }>(sql`
      INSERT INTO workforce.employee_information_requests
        (organization_id, employee_profile_id, requested_information, submitted_at)
      SELECT organization_id, employee_profile_id, ${requestedInformation}, ${context.now}
      FROM workforce.employee_profile_account_links
      WHERE organization_id = ${context.organizationId}::uuid AND employee_principal_id = ${context.principal.id}
        AND linked_at <= ${context.now}
      RETURNING id
    `);
    return result.rows[0]?.id;
  }

  async findOwn(context: ExecutionContext, requestId: string) {
    const result = await this.transaction.execute<{ outcome: DecideEmployeeInformationRequestInput['outcome'] | null }>(sql`
      SELECT decision.outcome
      FROM workforce.employee_information_requests request
      JOIN workforce.employee_profile_account_links link USING (organization_id, employee_profile_id)
      LEFT JOIN workforce.employee_information_request_decisions decision
        ON decision.organization_id = request.organization_id AND decision.request_id = request.id
      WHERE request.organization_id = ${context.organizationId}::uuid AND request.id = ${requestId}::uuid
        AND link.employee_principal_id = ${context.principal.id} AND link.linked_at <= ${context.now}
    `);
    return result.rows[0];
  }

  async listPending(context: ExecutionContext): Promise<PendingEmployeeInformationRequest[]> {
    const result = await this.transaction.execute<{
      requestId: string; employeeProfileId: string; requestedInformation: string; submittedAt: string;
    }>(sql`
      SELECT request.id AS "requestId", request.employee_profile_id AS "employeeProfileId",
        request.requested_information AS "requestedInformation", request.submitted_at AS "submittedAt"
      FROM workforce.employee_information_requests request
      LEFT JOIN workforce.employee_information_request_decisions decision
        ON decision.organization_id = request.organization_id AND decision.request_id = request.id
      WHERE request.organization_id = ${context.organizationId}::uuid AND decision.request_id IS NULL
      ORDER BY request.submitted_at, request.id
    `);
    return result.rows.map(row => ({ ...row, submittedAt: new Date(row.submittedAt) }));
  }

  async decide(context: ExecutionContext, input: DecideEmployeeInformationRequestInput): Promise<boolean> {
    const result = await this.transaction.execute(sql`
      INSERT INTO workforce.employee_information_request_decisions
        (organization_id, request_id, outcome, decided_by, decided_at)
      SELECT request.organization_id, request.id, ${input.outcome}, ${context.principal.id}, ${context.now}
      FROM workforce.employee_information_requests request
      JOIN workforce.employee_profile_account_links link USING (organization_id, employee_profile_id)
      WHERE request.organization_id = ${context.organizationId}::uuid AND request.id = ${input.requestId}::uuid
        AND request.submitted_at <= ${context.now} AND link.employee_principal_id <> ${context.principal.id}
      ON CONFLICT DO NOTHING
      RETURNING request_id
    `);
    return result.rows.length > 0;
  }
}
