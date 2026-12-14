import { sql, type SQL } from 'drizzle-orm';
import type { DatabaseTransaction } from '@wyatt/db';
import type { ExecutionContext } from '@wyatt/kernel';
import type {
  PreserveEmployeeConcernForChargeInput, RecordEmployeeConcernChargeDispositionInput,
  PublishEmployeeConcernInvestigationUpdateInput, RecordEmployeeConcernAssessmentInput, DiscloseEmployeeConcernConflictInput, EmployeeConcernConflictReferral, ReassignEmployeeConcernInput,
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
      this.assignedHandler(context),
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

  async discloseConflict(context: ExecutionContext, input: DiscloseEmployeeConcernConflictInput) {
    const result = await this.transaction.execute(sql`
      WITH suspended AS (
        UPDATE workforce.employee_manager_concerns
        SET handling_suspended = true
        WHERE organization_id = ${context.organizationId}::uuid AND id = ${input.concernId}::uuid
          AND contact_principal_id = ${context.principal.id} AND received_at <= ${context.now} AND NOT handling_suspended
        RETURNING organization_id, id, contact_principal_id
      )
      INSERT INTO workforce.employee_concern_conflicts (organization_id, concern_id, handler_principal_id, kind, disclosed_at)
      SELECT organization_id, id, contact_principal_id, ${input.kind}, ${context.now}
      FROM suspended
      RETURNING concern_id
    `);
    return result.rows.length > 0;
  }

  async listConflictReferrals(context: ExecutionContext) {
    const result = await this.transaction.execute<Omit<EmployeeConcernConflictReferral, 'disclosedAt'> & { disclosedAt: Date | string }>(sql`
      SELECT concern_id AS "concernId", handler_principal_id AS "handlerPrincipalId", kind, disclosed_at AS "disclosedAt"
      FROM workforce.employee_concern_conflicts
      WHERE organization_id = ${context.organizationId}::uuid
        AND disclosed_at <= ${context.now} AND reassigned_at IS NULL
        AND handler_principal_id <> ${context.principal.id}
      ORDER BY disclosed_at, concern_id
    `);
    return result.rows.map(row => ({ ...row, disclosedAt: new Date(row.disclosedAt) }));
  }

  async reassign(context: ExecutionContext, input: ReassignEmployeeConcernInput) {
    const result = await this.transaction.execute(sql`
      WITH reassigned AS (
        UPDATE workforce.employee_manager_concerns concern
        SET contact_principal_id = destination.principal_id, handling_suspended = false
        FROM workforce.employee_concern_conflicts conflict, workforce.employee_concern_contacts destination
        WHERE concern.organization_id = ${context.organizationId}::uuid AND concern.id = ${input.concernId}::uuid AND concern.handling_suspended
          AND conflict.organization_id = concern.organization_id AND conflict.concern_id = concern.id
          AND conflict.handler_principal_id = concern.contact_principal_id AND conflict.reassigned_at IS NULL
          AND conflict.disclosed_at <= ${context.now} AND conflict.handler_principal_id <> ${context.principal.id}
          AND destination.organization_id = concern.organization_id AND destination.principal_id = ${input.contactPrincipalId}
          AND destination.designated_at <= ${context.now}
          AND destination.principal_id NOT IN (concern.reporter_principal_id, concern.manager_id, coalesce(concern.routed_by, ''))
          AND NOT EXISTS (
            SELECT 1 FROM workforce.employee_concern_conflicts previous
            WHERE previous.organization_id = concern.organization_id AND previous.concern_id = concern.id
              AND previous.handler_principal_id IN (destination.principal_id, ${context.principal.id})
          )
        RETURNING concern.organization_id, concern.id, conflict.handler_principal_id
      )
      UPDATE workforce.employee_concern_conflicts conflict
      SET reassigned_to = ${input.contactPrincipalId}, reassigned_by = ${context.principal.id}, reassigned_at = ${context.now}
      FROM reassigned
      WHERE conflict.organization_id = reassigned.organization_id AND conflict.concern_id = reassigned.id
        AND conflict.handler_principal_id = reassigned.handler_principal_id
      RETURNING conflict.concern_id
    `);
    return result.rows.length > 0;
  }

  async preserveForCharge(context: ExecutionContext, input: PreserveEmployeeConcernForChargeInput) {
    const result = await this.transaction.execute(sql`
      INSERT INTO workforce.employee_concern_charge_holds
        (organization_id, concern_id, charge_reference, relevance, lawsuit_reference, placed_by, placed_at)
      SELECT organization_id, id, ${input.chargeReference}, ${input.relevance}, ${input.lawsuitReference ?? null},
        ${context.principal.id}, ${context.now}
      FROM workforce.employee_manager_concerns
      WHERE organization_id = ${context.organizationId}::uuid AND id = ${input.concernId}::uuid AND received_at <= ${context.now}
      FOR UPDATE
      ON CONFLICT (organization_id, concern_id, charge_reference) DO NOTHING
      RETURNING concern_id
    `);
    return result.rows.length > 0;
  }

  async recordChargeDisposition(context: ExecutionContext, input: RecordEmployeeConcernChargeDispositionInput) {
    const update = input.proceeding === 'charge'
      ? sql`charge_disposition_reference = ${input.dispositionReference}`
      : sql`lawsuit_disposition_reference = ${input.dispositionReference}`;
    const pending = input.proceeding === 'charge'
      ? sql`charge_disposition_reference IS NULL`
      : sql`lawsuit_reference IS NOT NULL AND lawsuit_disposition_reference IS NULL`;
    const result = await this.transaction.execute(sql`
      UPDATE workforce.employee_concern_charge_holds SET ${update}
      WHERE organization_id = ${context.organizationId}::uuid AND concern_id = ${input.concernId}::uuid
        AND charge_reference = ${input.chargeReference} AND placed_at <= ${context.now} AND ${pending}
      RETURNING concern_id
    `);
    return result.rows.length > 0;
  }

  async publishInvestigationUpdate(context: ExecutionContext, input: PublishEmployeeConcernInvestigationUpdateInput) {
    const concern = await this.transaction.execute(sql`
      SELECT id FROM workforce.employee_manager_concerns
      WHERE organization_id = ${context.organizationId}::uuid AND id = ${input.concernId}::uuid
        AND contact_principal_id = ${context.principal.id} AND received_at <= ${context.now} AND NOT handling_suspended
      FOR UPDATE
    `);
    if (!concern.rows.length) return false;

    const previous = input.kind === 'delay' ? input.previousExpectedUpdateAt : null;
    const reason = input.kind === 'delay' ? input.reason : null;
    const result = await this.transaction.execute(sql`
      INSERT INTO workforce.employee_concern_investigation_updates
        (organization_id, concern_id, expected_update_at, previous_expected_update_at, delay_reason, recorded_by, recorded_at)
      SELECT ${context.organizationId}::uuid, ${input.concernId}::uuid, ${input.expectedUpdateAt}, ${previous},
        ${reason}, ${context.principal.id}, ${context.now}
      FROM (SELECT 1) guard
      LEFT JOIN LATERAL (
        SELECT expected_update_at, recorded_at FROM workforce.employee_concern_investigation_updates
        WHERE organization_id = ${context.organizationId}::uuid AND concern_id = ${input.concernId}::uuid
        ORDER BY expected_update_at DESC LIMIT 1
      ) latest ON true
      WHERE latest.expected_update_at IS NOT DISTINCT FROM ${previous}::timestamptz
        AND (latest.recorded_at IS NULL OR latest.recorded_at <= ${context.now})
      RETURNING concern_id
    `);
    return result.rows.length > 0;
  }

  async recordAssessment(context: ExecutionContext, input: RecordEmployeeConcernAssessmentInput) {
    const result = await this.transaction.execute(sql`
      INSERT INTO workforce.employee_concern_assessments
        (organization_id, concern_id, information_gathered, remaining_gaps, employee_information_request, recorded_by, recorded_at)
      SELECT organization_id, id, ${input.informationGathered}, ${input.remainingGaps},
        ${input.employeeInformationRequest ?? null}, ${context.principal.id}, ${context.now}
      FROM workforce.employee_manager_concerns
      WHERE organization_id = ${context.organizationId}::uuid AND id = ${input.concernId}::uuid
        AND contact_principal_id = ${context.principal.id} AND received_at <= ${context.now} AND NOT handling_suspended
      FOR UPDATE
      RETURNING revision
    `);
    return result.rows.length > 0;
  }

  private latestAssessment(context: ExecutionContext) {
    return sql`
      LEFT JOIN LATERAL (
        SELECT information_gathered, remaining_gaps, employee_information_request
        FROM workforce.employee_concern_assessments assessment
        WHERE assessment.organization_id = concern.organization_id AND assessment.concern_id = concern.id
          AND assessment.recorded_at <= ${context.now}
        ORDER BY assessment.recorded_at DESC, assessment.revision DESC
        LIMIT 1
      ) assessment ON true
    `;
  }

  async acknowledge(context: ExecutionContext, concernId: string) {
    const result = await this.transaction.execute(sql`
      UPDATE workforce.employee_manager_concerns concern
      SET acknowledged_at = coalesce(acknowledged_at, ${context.now}),
        acknowledged_by = coalesce(acknowledged_by, ${context.principal.id})
      WHERE organization_id = ${context.organizationId}::uuid AND id = ${concernId}::uuid
        AND contact_principal_id = ${context.principal.id} AND received_at <= ${context.now}
        AND (acknowledged_at IS NULL OR acknowledged_at <= ${context.now}) AND NOT concern.handling_suspended
      RETURNING id
    `);
    return result.rows.length > 0;
  }

  async findOwn(context: ExecutionContext, concernId: string) {
    const row = await this.find<ReceiptRow & { acknowledgedAt: string | Date | null; employeeInformationRequest: string | null; expectedUpdateAt: Date | string | null; delayReason: string | null }>(context, concernId,
      sql`${receiptColumns}, CASE WHEN concern.acknowledged_at <= ${context.now}
        THEN concern.acknowledged_at END AS "acknowledgedAt",
        assessment.employee_information_request AS "employeeInformationRequest",
        investigation.expected_update_at AS "expectedUpdateAt", investigation.delay_reason AS "delayReason"`,
      sql`concern.reporter_principal_id = ${context.principal.id}`,
      sql`${this.latestAssessment(context)}
        LEFT JOIN LATERAL (
          SELECT expected_update_at, delay_reason FROM workforce.employee_concern_investigation_updates investigation
          WHERE investigation.organization_id = concern.organization_id AND investigation.concern_id = concern.id
            AND investigation.recorded_at <= ${context.now}
          ORDER BY investigation.expected_update_at DESC LIMIT 1
        ) investigation ON true`,
    );
    if (!row) return undefined;
    const { acknowledgedAt, employeeInformationRequest, expectedUpdateAt, delayReason, ...receipt } = row;
    return {
      ...receipt, ...(acknowledgedAt ? { acknowledgedAt: new Date(acknowledgedAt) } : {}),
      ...(employeeInformationRequest ? { employeeInformationRequest } : {}),
      ...(expectedUpdateAt ? { investigationUpdate: {
        status: 'unresolved' as const, expectedUpdateAt: new Date(expectedUpdateAt), ...(delayReason ? { delayReason } : {}),
      } } : {}),
    };
  }

  async findEvidenceForTriage(context: ExecutionContext, concernId: string, evidenceId: string) {
    const result = await this.transaction.execute<{ evidenceId: string; message: string }>(sql`
      SELECT evidence.id AS "evidenceId", evidence.message
      FROM workforce.employee_manager_concern_evidence evidence
      JOIN workforce.employee_manager_concerns concern
        ON concern.organization_id = evidence.organization_id AND concern.id = evidence.concern_id
      WHERE concern.organization_id = ${context.organizationId}::uuid AND concern.id = ${concernId}::uuid
        AND evidence.id = ${evidenceId}::uuid AND evidence.received_at <= ${context.now}
        AND concern.received_at <= ${context.now} AND ${this.assignedHandler(context)}
    `);
    return result.rows[0];
  }

  async findForTriage(context: ExecutionContext, concernId: string) {
    const row = await this.find<ReceiptRow & Pick<EmployeeManagerConcernForTriage, 'concernText' | 'evidence'> & { assessment: EmployeeManagerConcernForTriage['assessment'] | null }>(context, concernId,
      sql`${receiptColumns}, concern.concern_text AS "concernText", (
        SELECT coalesce(jsonb_agg(jsonb_build_object('evidenceId', evidence.id, 'message', evidence.message)
          ORDER BY evidence.received_at, evidence.id), '[]'::jsonb)
        FROM workforce.employee_manager_concern_evidence evidence
        WHERE evidence.organization_id = concern.organization_id AND evidence.concern_id = concern.id
          AND evidence.received_at <= ${context.now}
      ) AS evidence, CASE WHEN assessment.information_gathered IS NOT NULL THEN
        jsonb_build_object('status', 'under_assessment', 'informationGathered', assessment.information_gathered,
          'remainingGaps', assessment.remaining_gaps) END AS assessment`,
      this.assignedHandler(context),
      this.latestAssessment(context),
    );
    if (!row) return undefined;
    const { assessment, ...details } = row;
    return { ...details, ...(assessment ? { assessment } : {}) };
  }

  private assignedHandler(context: ExecutionContext) {
    return sql`concern.contact_principal_id = ${context.principal.id} AND NOT concern.handling_suspended`;
  }

  private async find<Row extends ReceiptRow>(context: ExecutionContext, concernId: string, columns: SQL, audience: SQL, joins = sql.empty()) {
    const result = await this.transaction.execute<Row>(sql`
      SELECT ${columns}
      FROM workforce.employee_manager_concerns concern
      JOIN workforce.employee_concern_contacts contact
        ON contact.organization_id = concern.organization_id AND contact.principal_id = concern.contact_principal_id
      ${joins}
      WHERE concern.organization_id = ${context.organizationId}::uuid AND concern.id = ${concernId}::uuid
        AND concern.received_at <= ${context.now} AND ${audience}
    `);
    const row = result.rows[0];
    return row && { ...row, receivedAt: new Date(row.receivedAt) };
  }
}
