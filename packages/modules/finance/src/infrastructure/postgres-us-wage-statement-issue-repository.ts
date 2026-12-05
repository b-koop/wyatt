import { sql } from 'drizzle-orm';
import type { DatabaseTransaction } from '@wyatt/db';
import type { ExecutionContext } from '@wyatt/kernel';
import type {
  ReportUsWageStatementIssueInput, ReviewUsWageStatementIssueInput, UsWageStatementIssue, UsWageStatementIssueRepository,
} from '../application/us-wage-statement-issue.ts';

function issueColumns(context: ExecutionContext) {
  return sql`id AS "issueId", employee_principal_id AS "employeePrincipalId", issue,
    CASE WHEN reviewed_at <= ${context.now} THEN decision ELSE 'pending_review' END AS decision,
    CASE WHEN reviewed_at <= ${context.now} THEN correction_id END AS "correctionId"`;
}

export class PostgresUsWageStatementIssueRepository implements UsWageStatementIssueRepository {
  constructor(private readonly transaction: DatabaseTransaction) {}

  async report(context: ExecutionContext, input: ReportUsWageStatementIssueInput) {
    const result = await this.transaction.execute(sql`
      INSERT INTO finance.us_wage_statement_issues (organization_id, id, employee_principal_id, reported_at, issue)
      SELECT organization_id, ${input.issueId}::uuid, employee_principal_id, ${context.now}, ${input.issue}
      FROM finance.us_wage_statement_delivery
      WHERE organization_id = ${context.organizationId}::uuid AND employee_principal_id = ${context.principal.id}
        AND furnished_at <= ${context.now}
      ON CONFLICT (organization_id, id) DO NOTHING RETURNING id
    `);
    if (result.rows.length > 0) return true;
    const report = await this.readOwn(context, input.issueId);
    return report?.issue === input.issue;
  }

  async readOwn(context: ExecutionContext, id: string) {
    const result = await this.transaction.execute<UsWageStatementIssue>(sql`
      SELECT ${issueColumns(context)} FROM finance.us_wage_statement_issues
      WHERE organization_id = ${context.organizationId}::uuid AND employee_principal_id = ${context.principal.id}
        AND id = ${id}::uuid AND reported_at <= ${context.now}
    `);
    return result.rows[0];
  }

  async listPending(context: ExecutionContext) {
    const result = await this.transaction.execute<UsWageStatementIssue>(sql`
      SELECT ${issueColumns(context)} FROM finance.us_wage_statement_issues
      WHERE organization_id = ${context.organizationId}::uuid AND reported_at <= ${context.now}
        AND (reviewed_at IS NULL OR reviewed_at > ${context.now})
      ORDER BY reported_at, id
    `);
    return result.rows;
  }

  async review(context: ExecutionContext, input: ReviewUsWageStatementIssueInput) {
    const correctionId = input.decision === 'correction_required' ? input.correctionId : null;
    const result = await this.transaction.execute(sql`
      UPDATE finance.us_wage_statement_issues report
      SET decision = ${input.decision}, reviewed_by = ${context.principal.id}, reviewed_at = coalesce(report.reviewed_at, ${context.now}),
        correction_id = ${correctionId}::uuid
      FROM finance.us_wage_statement_delivery delivery
      WHERE report.organization_id = ${context.organizationId}::uuid AND report.id = ${input.issueId}::uuid
        AND delivery.organization_id = report.organization_id AND delivery.employee_principal_id = report.employee_principal_id
        AND report.reported_at <= ${context.now} AND report.employee_principal_id <> ${context.principal.id}
        AND (${correctionId}::uuid IS NULL OR EXISTS (
          SELECT 1 FROM finance.us_wage_statement_corrections correction
          WHERE correction.organization_id = report.organization_id AND correction.id = ${correctionId}::uuid
            AND correction.filed_statement_reference = delivery.document_reference::text
            AND correction.confirmed_at <= ${context.now}
        ))
        AND (report.reviewed_at IS NULL OR (report.reviewed_at <= ${context.now} AND report.decision = ${input.decision}
          AND report.reviewed_by = ${context.principal.id} AND report.correction_id IS NOT DISTINCT FROM ${correctionId}::uuid))
      RETURNING report.id
    `);
    return result.rows.length > 0;
  }
}
