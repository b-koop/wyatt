import { sql } from 'drizzle-orm';
import type { DatabaseTransaction } from '@wyatt/db';
import type { ExecutionContext } from '@wyatt/kernel';
import type { EmployeeI9SectionOneReceipt, EmployeeI9SectionOneRepository } from '../application/employee-i9-section-one.ts';

const linkedReviews = sql`onboarding.employee_i9_reviews review
  JOIN workforce.employee_profile_account_links link
    ON link.organization_id = review.organization_id AND link.employee_profile_id = review.employee_profile_id`;

function ownApplicableReview(context: ExecutionContext) {
  return sql`review.organization_id = ${context.organizationId}::uuid AND review.form_i9_applies IS TRUE
    AND review.recorded_at <= ${context.now} AND link.employee_principal_id = ${context.principal.id}
    AND link.linked_at <= ${context.now}`;
}

export class PostgresEmployeeI9SectionOneRepository implements EmployeeI9SectionOneRepository {
  constructor(private readonly transaction: DatabaseTransaction) {}

  async submit(context: ExecutionContext, reference: string) {
    await this.transaction.execute(sql`
      INSERT INTO onboarding.employee_i9_section_one_submissions
        (organization_id, employee_profile_id, employee_principal_id, submission_reference, submitted_at)
      SELECT review.organization_id, review.employee_profile_id, link.employee_principal_id, ${reference}::uuid, ${context.now}
      FROM ${linkedReviews}
      WHERE ${ownApplicableReview(context)} AND review.first_work_date IS NOT NULL
      ON CONFLICT (organization_id, employee_profile_id) DO NOTHING
    `);
  }

  async readOwn(context: ExecutionContext, reference?: string): Promise<EmployeeI9SectionOneReceipt | undefined> {
    const referenceFilter = reference === undefined ? sql`` : sql`AND submission.submission_reference = ${reference}::uuid`;
    const result = await this.transaction.execute<{ submittedAt: string | Date; employerComplete: boolean }>(sql`
      SELECT submission.submitted_at AS "submittedAt", review.section2_status = 'complete' AS "employerComplete"
      FROM ${linkedReviews}
      JOIN onboarding.employee_i9_section_one_submissions submission
        ON submission.organization_id = review.organization_id AND submission.employee_profile_id = review.employee_profile_id
      WHERE ${ownApplicableReview(context)} AND submission.employee_principal_id = ${context.principal.id}
        AND submission.submitted_at <= ${context.now} ${referenceFilter}
    `);
    const row = result.rows[0];
    return row && {
      status: 'submitted', submittedAt: new Date(row.submittedAt), remainingStep: row.employerComplete ? 'none' : 'employer',
    };
  }
}
