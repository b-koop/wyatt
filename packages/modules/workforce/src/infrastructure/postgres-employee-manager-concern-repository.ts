import { sql, type SQL } from 'drizzle-orm';
import type { DatabaseTransaction } from '@wyatt/db';
import type { ExecutionContext } from '@wyatt/kernel';
import type {
  RouteEmployeeManagerConcernInput, ReportPossibleRetaliationInput, AddEmployeeManagerConcernEvidenceInput, DesignateEmployeeConcernContactInput, EmployeeManagerConcernForTriage, EmployeeManagerConcernRepository, SubmitEmployeeManagerConcernInput,
} from '../application/employee-manager-concern.ts';

type ReceiptRow = { concernId: string; contactName: string; contactPrincipalId: string; receivedAt: string | Date };

const receiptColumns = sql`concern.id AS "concernId", contact.contact_name AS "contactName", contact.principal_id AS "contactPrincipalId", concern.received_at AS "receivedAt"`;

export class PostgresEmployeeManagerConcernRepository implements EmployeeManagerConcernRepository {
  constructor(private readonly transaction: DatabaseTransaction) {}

  async designate(context: ExecutionContext, input: DesignateEmployeeConcernContactInput) {
    const result = await this.transaction.execute(sql`
      INSERT INTO workforce.employee_concern_contacts
        (organization_id, principal_id, contact_name, designated_at, designated_by)
      VALUES (${context.organizationId}::uuid, ${input.contactPrincipalId}, ${input.contactName}, ${context.now}, ${context.principal.id})
      ON CONFLICT (organization_id, principal_id) DO NOTHING
      RETURNING principal_id
    `);
    return result.rows.length > 0;
  }

  async submit(context: ExecutionContext, input: SubmitEmployeeManagerConcernInput & { employeeProfileId: string; managerId: string }) {
    const result = await this.transaction.execute<{ id: string }>(sql`
      INSERT INTO workforce.employee_manager_concerns
        (organization_id, employee_profile_id, reporter_principal_id, manager_id, contact_principal_id, concern_text, received_at)
      SELECT contact.organization_id, link.employee_profile_id, link.employee_principal_id, ${input.managerId},
        contact.principal_id, ${input.concernText}, ${context.now}
      FROM workforce.employee_concern_contacts contact
      JOIN workforce.employee_profile_account_links link ON link.organization_id = contact.organization_id
      WHERE contact.organization_id = ${context.organizationId}::uuid AND contact.principal_id = ${input.contactPrincipalId}
        AND contact.designated_at <= ${context.now}
        AND link.employee_profile_id = ${input.employeeProfileId}::uuid
        AND link.employee_principal_id = ${context.principal.id} AND link.linked_at <= ${context.now}
      RETURNING id
    `);
    return result.rows[0]?.id;
  }

  async sendConfidentialityNotice(context: ExecutionContext, concernId: string, message: string) {
    const result = await this.transaction.execute(sql`
      UPDATE workforce.employee_manager_concerns
      SET confidentiality_notice_sent_at = coalesce(confidentiality_notice_sent_at, ${context.now}),
        confidentiality_notice_message = coalesce(confidentiality_notice_message, ${message})
      WHERE organization_id = ${context.organizationId}::uuid AND id = ${concernId}::uuid
        AND routed_by = ${context.principal.id} AND received_at <= ${context.now}
        AND (confidentiality_notice_sent_at IS NULL OR confidentiality_notice_sent_at <= ${context.now})
      RETURNING id
    `);
    return result.rows.length > 0;
  }

  async findOwnConfidentialityNotice(context: ExecutionContext, concernId: string) {
    const result = await this.transaction.execute<{ sentAt: Date | string; message: string }>(sql`
      SELECT confidentiality_notice_sent_at AS "sentAt", confidentiality_notice_message AS message
      FROM workforce.employee_manager_concerns
      WHERE organization_id = ${context.organizationId}::uuid AND id = ${concernId}::uuid
        AND reporter_principal_id = ${context.principal.id} AND confidentiality_notice_sent_at <= ${context.now}
    `);
    const row = result.rows[0];
    return row && { message: row.message, sentAt: new Date(row.sentAt) };
  }

  async route(context: ExecutionContext, input: RouteEmployeeManagerConcernInput) {
    const result = await this.transaction.execute<{ id: string }>(sql`
      WITH RECURSIVE reporting_chain (origin, principal_id) AS (
        SELECT principal_id, principal_id
        FROM (VALUES (${input.implicatedManagerId}::text), (${input.contactPrincipalId}::text)) AS seed(principal_id)
        UNION
        SELECT chain.origin, profile.manager_id
        FROM reporting_chain chain
        JOIN workforce.employee_profile_account_links link ON link.employee_principal_id = chain.principal_id
        JOIN workforce.employee_profiles profile
          ON profile.organization_id = link.organization_id AND profile.id = link.employee_profile_id
        WHERE link.organization_id = ${context.organizationId}::uuid AND link.linked_at <= ${context.now}
      )
      INSERT INTO workforce.employee_manager_concerns
        (organization_id, employee_profile_id, reporter_principal_id, manager_id, contact_principal_id, concern_text, received_at, routed_by)
      SELECT contact.organization_id, link.employee_profile_id, link.employee_principal_id, ${input.implicatedManagerId},
        contact.principal_id, ${input.concernText}, ${context.now}, ${context.principal.id}
      FROM workforce.employee_concern_contacts contact
      JOIN workforce.employee_profile_account_links link ON link.organization_id = contact.organization_id
      WHERE contact.organization_id = ${context.organizationId}::uuid AND contact.principal_id = ${input.contactPrincipalId}
        AND contact.designated_at <= ${context.now}
        AND link.employee_principal_id = ${input.employeePrincipalId} AND link.linked_at <= ${context.now}
        AND NOT EXISTS (SELECT 1 FROM reporting_chain
          WHERE origin <> principal_id
            AND principal_id IN (${input.implicatedManagerId}, ${input.contactPrincipalId}))
      RETURNING id
    `);
    return result.rows[0]?.id;
  }

  async reportPossibleRetaliation(context: ExecutionContext, input: ReportPossibleRetaliationInput) {
    const result = await this.transaction.execute<{ id: string }>(sql`
      INSERT INTO workforce.employee_retaliation_reports (organization_id, concern_id, description, received_at)
      SELECT organization_id, id, ${input.description}, ${context.now}
      FROM workforce.employee_manager_concerns
      WHERE organization_id = ${context.organizationId}::uuid AND id = ${input.concernId}::uuid
        AND reporter_principal_id = ${context.principal.id} AND received_at <= ${context.now}
      RETURNING id
    `);
    return result.rows[0]?.id;
  }

  async findRetaliationReports(context: ExecutionContext, concernId: string) {
    type Report = { reportId: string; concernId: string; description: string; receivedAt: string };
    const record = await this.find<ReceiptRow & { reports: Report[] }>(context, concernId, sql`
      ${receiptColumns}, (
        SELECT coalesce(jsonb_agg(jsonb_build_object('reportId', report.id, 'concernId', report.concern_id,
          'description', report.description, 'receivedAt', report.received_at)
          ORDER BY report.received_at, report.id), '[]'::jsonb)
        FROM workforce.employee_retaliation_reports report
        WHERE report.organization_id = concern.organization_id AND report.concern_id = concern.id
          AND report.received_at <= ${context.now}
      ) AS reports`,
      sql`concern.contact_principal_id = ${context.principal.id}`,
    );
    return record?.reports.map(report => ({ ...report, receivedAt: new Date(report.receivedAt) }));
  }

  async addEvidence(context: ExecutionContext, input: AddEmployeeManagerConcernEvidenceInput) {
    const result = await this.transaction.execute<{ evidenceId: string; receivedAt: string | Date }>(sql`
      INSERT INTO workforce.employee_manager_concern_evidence
        (organization_id, concern_id, submitted_by, message, received_at)
      SELECT organization_id, id, reporter_principal_id, ${input.message}, ${context.now}
      FROM workforce.employee_manager_concerns
      WHERE organization_id = ${context.organizationId}::uuid AND id = ${input.concernId}::uuid
        AND reporter_principal_id = ${context.principal.id} AND received_at <= ${context.now}
      RETURNING id AS "evidenceId", received_at AS "receivedAt"
    `);
    const row = result.rows[0];
    return row && { concernId: input.concernId, evidenceId: row.evidenceId, receivedAt: new Date(row.receivedAt) };
  }

  async acknowledge(context: ExecutionContext, concernId: string) {
    const result = await this.transaction.execute(sql`
      UPDATE workforce.employee_manager_concerns
      SET acknowledged_at = coalesce(acknowledged_at, ${context.now}),
        acknowledged_by = coalesce(acknowledged_by, ${context.principal.id})
      WHERE organization_id = ${context.organizationId}::uuid AND id = ${concernId}::uuid
        AND contact_principal_id = ${context.principal.id} AND received_at <= ${context.now}
        AND (acknowledged_at IS NULL OR acknowledged_at <= ${context.now})
      RETURNING id
    `);
    return result.rows.length > 0;
  }

  async findOwn(context: ExecutionContext, concernId: string) {
    const row = await this.find<ReceiptRow & { acknowledgedAt: string | Date | null }>(context, concernId,
      sql`${receiptColumns}, CASE WHEN concern.acknowledged_at <= ${context.now}
        THEN concern.acknowledged_at END AS "acknowledgedAt"`,
      sql`concern.reporter_principal_id = ${context.principal.id}`,
    );
    if (!row) return undefined;
    const { acknowledgedAt, ...receipt } = row;
    return { ...receipt, ...(acknowledgedAt ? { acknowledgedAt: new Date(acknowledgedAt) } : {}) };
  }

  async findForTriage(context: ExecutionContext, concernId: string) {
    return this.find<ReceiptRow & Pick<EmployeeManagerConcernForTriage, 'concernText' | 'evidence'>>(context, concernId,
      sql`${receiptColumns}, concern.concern_text AS "concernText", (
        SELECT coalesce(jsonb_agg(jsonb_build_object('evidenceId', evidence.id, 'message', evidence.message)
          ORDER BY evidence.received_at, evidence.id), '[]'::jsonb)
        FROM workforce.employee_manager_concern_evidence evidence
        WHERE evidence.organization_id = concern.organization_id AND evidence.concern_id = concern.id
          AND evidence.received_at <= ${context.now}
      ) AS evidence`,
      sql`concern.contact_principal_id = ${context.principal.id}`,
    );
  }

  private async find<Row extends ReceiptRow>(context: ExecutionContext, concernId: string, columns: SQL, audience: SQL) {
    const result = await this.transaction.execute<Row>(sql`
      SELECT ${columns}
      FROM workforce.employee_manager_concerns concern
      JOIN workforce.employee_concern_contacts contact
        ON contact.organization_id = concern.organization_id AND contact.principal_id = concern.contact_principal_id
      WHERE concern.organization_id = ${context.organizationId}::uuid AND concern.id = ${concernId}::uuid
        AND concern.received_at <= ${context.now} AND ${audience}
    `);
    const row = result.rows[0];
    return row && { ...row, receivedAt: new Date(row.receivedAt) };
  }
}
