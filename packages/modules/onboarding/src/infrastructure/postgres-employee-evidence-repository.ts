import { sql } from 'drizzle-orm';
import type { DatabaseTransaction } from '@wyatt/db';
import type { ExecutionContext } from '@wyatt/kernel';
import type {
  AssignedEmployeeEvidence, EmployeeEvidenceRepository, EmployeeEvidenceReview, RequestEmployeeEvidenceInput, ReviewEmployeeEvidenceInput, SubmitEmployeeEvidenceInput,
} from '../application/employee-evidence.ts';

function evidenceStatusAt(now: Date) {
  return sql`CASE WHEN reviewed_at <= ${now} THEN outcome
    WHEN submitted_at <= ${now} THEN 'submitted' ELSE 'requested' END`;
}

export class PostgresEmployeeEvidenceRepository implements EmployeeEvidenceRepository {
  constructor(private readonly transaction: DatabaseTransaction) {}

  async request(context: ExecutionContext, input: RequestEmployeeEvidenceInput) {
    const result = await this.transaction.execute<{ id: string }>(sql`
      INSERT INTO onboarding.employee_evidence (organization_id, employee_principal_id, requirement, requested_at, reviewer_principal_id)
      SELECT organization_id, employee_principal_id, ${input.requirement}, ${context.now}, ${context.principal.id}
      FROM onboarding.employee_onboarding_plans
      WHERE organization_id = ${context.organizationId}::uuid AND employee_principal_id = ${input.employeePrincipalId}
        AND prepared_at <= ${context.now}
      RETURNING id
    `);
    return result.rows[0]?.id;
  }

  async submit(context: ExecutionContext, input: SubmitEmployeeEvidenceInput) {
    const result = await this.transaction.execute(sql`
      UPDATE onboarding.employee_evidence SET document_reference = ${input.documentReference}::uuid,
        submitted_at = coalesce(submitted_at, ${context.now})
      WHERE organization_id = ${context.organizationId}::uuid AND id = ${input.requestId}::uuid
        AND employee_principal_id = ${context.principal.id} AND requested_at <= ${context.now}
        AND (submitted_at IS NULL OR (submitted_at <= ${context.now} AND document_reference = ${input.documentReference}::uuid))
      RETURNING id
    `);
    return result.rows.length > 0;
  }

  async read(context: ExecutionContext, id: string) {
    const result = await this.transaction.execute<EmployeeEvidenceReview>(sql`
      SELECT requirement, CASE WHEN submitted_at <= ${context.now} THEN document_reference END AS "documentReference",
        ${evidenceStatusAt(context.now)} AS status,
        CASE WHEN reviewed_at <= ${context.now} THEN reason END AS reason
      FROM onboarding.employee_evidence
      WHERE organization_id = ${context.organizationId}::uuid AND id = ${id}::uuid
        AND reviewer_principal_id = ${context.principal.id} AND requested_at <= ${context.now}
    `);
    return result.rows[0];
  }

  async listAssigned(context: ExecutionContext) {
    const result = await this.transaction.execute<AssignedEmployeeEvidence>(sql`
      SELECT id AS "requestId", employee_principal_id AS "employeePrincipalId",
        requirement, ${evidenceStatusAt(context.now)} AS status
      FROM onboarding.employee_evidence
      WHERE organization_id = ${context.organizationId}::uuid
        AND reviewer_principal_id = ${context.principal.id} AND requested_at <= ${context.now}
      ORDER BY requested_at DESC, id
    `);
    return result.rows;
  }

  async review(context: ExecutionContext, input: ReviewEmployeeEvidenceInput) {
    const result = await this.transaction.execute(sql`
      UPDATE onboarding.employee_evidence SET outcome = ${input.outcome},
        reason = ${input.outcome === 'needs_correction' ? input.reason : null}, reviewed_at = ${context.now}
      WHERE organization_id = ${context.organizationId}::uuid AND id = ${input.requestId}::uuid
        AND reviewer_principal_id = ${context.principal.id} AND submitted_at <= ${context.now} AND reviewed_at IS NULL
      RETURNING id
    `);
    return result.rows.length > 0;
  }
}
