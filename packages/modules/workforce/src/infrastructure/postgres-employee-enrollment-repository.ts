import { sql } from 'drizzle-orm';
import type { DatabaseTransaction } from '@wyatt/db';
import type { ExecutionContext } from '@wyatt/kernel';
import type { EmployeeEnrollment, EmployeeEnrollmentRepository, PublishEmployeeEnrollmentInput } from '../application/employee-enrollment.ts';

export class PostgresEmployeeEnrollmentRepository implements EmployeeEnrollmentRepository {
  constructor(private readonly transaction: DatabaseTransaction) {}

  async publish(context: ExecutionContext, input: PublishEmployeeEnrollmentInput): Promise<string | undefined> {
    const result = await this.transaction.execute<{ id: string }>(sql`
      INSERT INTO workforce.employee_enrollment_offers
        (organization_id, employee_profile_id, plan_name, plan_document_reference, eligibility_terms,
          options, opens_on, election_deadline, published_at, published_by)
      SELECT organization_id, employee_profile_id, ${input.planName}, ${input.planDocumentReference}, ${input.eligibilityTerms},
        ${JSON.stringify(input.options)}::jsonb, ${input.opensOn}::date, ${input.electionDeadline}::date,
        ${context.now}, ${context.principal.id}
      FROM workforce.employee_profile_account_links
      WHERE organization_id = ${context.organizationId}::uuid AND employee_profile_id = ${input.employeeProfileId}::uuid
        AND linked_at <= ${context.now}
      RETURNING id
    `);
    return result.rows[0]?.id;
  }

  async findOwn(context: ExecutionContext, enrollmentId: string): Promise<EmployeeEnrollment | undefined> {
    const result = await this.transaction.execute<Readonly<EmployeeEnrollment>>(sql`
      SELECT offer.id AS "enrollmentId", offer.plan_name AS "planName", offer.plan_document_reference AS "planDocumentReference",
        offer.eligibility_terms AS "eligibilityTerms", offer.options, offer.opens_on::text AS "opensOn",
        offer.election_deadline::text AS "electionDeadline"
      FROM workforce.employee_enrollment_offers offer
      JOIN workforce.employee_profile_account_links link USING (organization_id, employee_profile_id)
      WHERE offer.organization_id = ${context.organizationId}::uuid AND offer.id = ${enrollmentId}::uuid
        AND link.employee_principal_id = ${context.principal.id}
        AND offer.published_at <= ${context.now} AND link.linked_at <= ${context.now}
    `);
    return result.rows[0];
  }
}
