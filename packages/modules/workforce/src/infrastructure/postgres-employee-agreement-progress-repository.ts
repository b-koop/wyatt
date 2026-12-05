import { sql } from 'drizzle-orm';
import type { ExecutionContext } from '@wyatt/kernel';
import type { DatabaseTransaction } from '@wyatt/db';
import type { EmployeeAgreementProgress, EmployeeAgreementProgressRepository } from '../application/employee-agreement-progress.ts';

const columns = sql`
  id AS "agreementId", employee_profile_id AS "employeeProfileId",
  review_status AS "reviewStatus", response_status AS "responseStatus", revision
`;

export class PostgresEmployeeAgreementProgressRepository implements EmployeeAgreementProgressRepository {
  constructor(private readonly transaction: DatabaseTransaction) {}

  async create(context: ExecutionContext, input: Parameters<EmployeeAgreementProgressRepository['create']>[1]) {
    const result = await this.transaction.execute<EmployeeAgreementProgress>(sql`
      INSERT INTO workforce.employee_agreement_progress
        (organization_id, employee_profile_id, review_status, response_status, recorded_at, recorded_by)
      SELECT organization_id, id, ${input.reviewStatus ?? 'unknown'}, ${input.responseStatus ?? 'unknown'},
        ${context.now}, ${context.principal.id}
      FROM workforce.employee_profiles
      WHERE organization_id = ${context.organizationId}::uuid AND id = ${input.employeeProfileId}::uuid
      RETURNING ${columns}
    `);
    return result.rows[0];
  }

  async update(context: ExecutionContext, input: Parameters<EmployeeAgreementProgressRepository['update']>[1]) {
    const result = await this.transaction.execute<EmployeeAgreementProgress>(sql`
      UPDATE workforce.employee_agreement_progress
      SET review_status = COALESCE(${input.reviewStatus ?? null}, review_status),
        response_status = COALESCE(${input.responseStatus ?? null}, response_status),
        revision = revision + 1, recorded_at = ${context.now}, recorded_by = ${context.principal.id}
      WHERE organization_id = ${context.organizationId}::uuid AND id = ${input.agreementId}::uuid
        AND revision = ${input.expectedRevision} AND recorded_at <= ${context.now}
      RETURNING ${columns}
    `);
    return result.rows[0];
  }

  async find(context: ExecutionContext, agreementId: string) {
    const result = await this.transaction.execute<EmployeeAgreementProgress>(sql`
      SELECT ${columns}
      FROM workforce.employee_agreement_progress
      WHERE organization_id = ${context.organizationId}::uuid AND id = ${agreementId}::uuid
        AND recorded_at <= ${context.now}
    `);
    return result.rows[0];
  }
}
