import { sql } from 'drizzle-orm';
import type { DatabaseTransaction } from '@wyatt/db';
import type { ExecutionContext } from '@wyatt/kernel';
import type { IssueEmployeeEnrollmentDeadlineNoticeInput, ElectionTerms, LifeEventRule, EmployeeEnrollmentLifeEventReport, ReportEmployeeEnrollmentLifeEventInput, EmployeeEnrollment, EmployeeEnrollmentElection, EmployeeEnrollmentElectionCorrectionView, RequestEmployeeEnrollmentElectionCorrectionInput, EmployeeEnrollmentRepository, PublishEmployeeEnrollmentInput, SubmitEmployeeEnrollmentElectionInput } from '../application/employee-enrollment.ts';

type ElectionReceiptRow = Omit<EmployeeEnrollmentElection, 'submittedAt'> & { submittedAt: string };

export const electionNeedsConfirmation = sql`
  offer.confirmation_required OR EXISTS (
    SELECT 1 FROM jsonb_array_elements(offer.options) AS item(option)
    WHERE option ->> 'code' = election.option_code AND option ? 'dependentEvidenceRequirement'
  )
`;

const electionReceiptColumns = sql`
  election.id AS "electionId", election.enrollment_id AS "enrollmentId", election.option_code AS "optionCode",
  election.submitted_at AS "submittedAt", offer.election_effective_on::text AS "effectiveOn",
  CASE WHEN ${electionNeedsConfirmation} THEN 'pending_confirmation' ELSE 'recorded' END AS status
`;

const electionSource = sql`
  FROM workforce.employee_enrollment_elections election
  JOIN workforce.employee_enrollment_offers offer
    ON offer.organization_id = election.organization_id AND offer.id = election.enrollment_id
  JOIN workforce.employee_profile_account_links link
    ON link.organization_id = offer.organization_id AND link.employee_profile_id = offer.employee_profile_id
`;

function ownElectionPredicate(context: ExecutionContext, electionId: string) {
  return sql`election.organization_id = ${context.organizationId}::uuid AND election.id = ${electionId}::uuid
    AND link.employee_principal_id = ${context.principal.id} AND link.linked_at <= ${context.now}`;
}

const lifeEventColumns = sql`
  report.id AS "reportId", report.enrollment_id AS "enrollmentId", report.event_code AS "eventCode",
  report.occurred_on::text AS "occurredOn", report.reporting_deadline::text AS "reportingDeadline",
  report.evidence_requirements AS "evidenceRequirements",
  'pending_eligibility_review' AS status, 'plan_and_applicable_law' AS "reviewBasis"
`;

export class PostgresEmployeeEnrollmentRepository implements EmployeeEnrollmentRepository {
  constructor(private readonly transaction: DatabaseTransaction) {}

  async publish(context: ExecutionContext, input: PublishEmployeeEnrollmentInput): Promise<string | undefined> {
    const amendmentScope = input.amendsEnrollmentId === undefined ? sql`` : sql`
      AND EXISTS (
        SELECT 1 FROM workforce.employee_enrollment_offers prior
        WHERE prior.organization_id = link.organization_id AND prior.employee_profile_id = link.employee_profile_id
          AND prior.id = ${input.amendsEnrollmentId}::uuid AND prior.published_at <= ${context.now}
          AND prior.plan_name = ${input.planName} AND prior.plan_document_reference <> ${input.planDocumentReference}
      )
    `;
    const result = await this.transaction.execute<{ id: string }>(sql`
      INSERT INTO workforce.employee_enrollment_offers
        (organization_id, employee_profile_id, plan_name, plan_document_reference, eligibility_terms,
          options, opens_on, election_deadline, published_at, published_by, election_effective_on, confirmation_required, late_election_policy, life_event_rules)
      SELECT organization_id, employee_profile_id, ${input.planName}, ${input.planDocumentReference}, ${input.eligibilityTerms},
        ${JSON.stringify(input.options)}::jsonb, ${input.opensOn}::date, ${input.electionDeadline}::date,
        ${context.now}, ${context.principal.id}, ${input.electionTerms?.effectiveOn ?? null}::date,
        ${input.electionTerms?.confirmationRequired ?? null}, ${input.electionTerms?.lateElectionPolicy ?? null},
        ${input.lifeEventRules ? JSON.stringify(input.lifeEventRules) : null}::jsonb
      FROM workforce.employee_profile_account_links link
      WHERE organization_id = ${context.organizationId}::uuid AND employee_profile_id = ${input.employeeProfileId}::uuid
        AND linked_at <= ${context.now}
        ${amendmentScope}
      RETURNING id
    `);
    return result.rows[0]?.id;
  }

  async findOwn(context: ExecutionContext, enrollmentId: string): Promise<EmployeeEnrollment | undefined> {
    const result = await this.transaction.execute<Readonly<EmployeeEnrollment> & {
      effectiveOn: string | null;
      confirmationRequired: boolean | null;
      lateElectionPolicy: NonNullable<ElectionTerms['lateElectionPolicy']> | null;
      lifeEventRules: LifeEventRule[] | null;
    }>(sql`
      SELECT offer.id AS "enrollmentId", offer.plan_name AS "planName", offer.plan_document_reference AS "planDocumentReference",
        offer.eligibility_terms AS "eligibilityTerms", offer.options, offer.opens_on::text AS "opensOn",
        offer.election_deadline::text AS "electionDeadline", offer.election_effective_on::text AS "effectiveOn",
        offer.confirmation_required AS "confirmationRequired", offer.late_election_policy AS "lateElectionPolicy",
        offer.life_event_rules AS "lifeEventRules"
      FROM workforce.employee_enrollment_offers offer
      JOIN workforce.employee_profile_account_links link USING (organization_id, employee_profile_id)
      WHERE offer.organization_id = ${context.organizationId}::uuid AND offer.id = ${enrollmentId}::uuid
        AND link.employee_principal_id = ${context.principal.id}
        AND offer.published_at <= ${context.now} AND link.linked_at <= ${context.now}
    `);
    const row = result.rows[0];
    if (!row) return undefined;
    const { effectiveOn, confirmationRequired, lateElectionPolicy, lifeEventRules, ...terms } = row;
    const enrollment = { ...terms, ...(lifeEventRules === null ? {} : { lifeEventRules }) };
    return effectiveOn && confirmationRequired !== null
      ? {
          ...enrollment,
          electionTerms: {
            effectiveOn, confirmationRequired, ...(lateElectionPolicy === null ? {} : { lateElectionPolicy }),
          },
        }
      : enrollment;
  }

  async issueDeadlineNotice(context: ExecutionContext, input: IssueEmployeeEnrollmentDeadlineNoticeInput): Promise<boolean> {
    const result = await this.transaction.execute(sql`
      INSERT INTO workforce.employee_enrollment_deadline_notices
        (organization_id, enrollment_id, contact_path, employer_instructions, issued_at, issued_by)
      SELECT offer.organization_id, offer.id, ${input.contactPath}, ${input.employerInstructions}, ${context.now}, ${context.principal.id}
      FROM workforce.employee_enrollment_offers offer
      JOIN workforce.employee_profile_account_links link USING (organization_id, employee_profile_id)
      WHERE offer.organization_id = ${context.organizationId}::uuid AND offer.id = ${input.enrollmentId}::uuid
        AND offer.published_at <= ${context.now} AND offer.election_deadline >= ${context.now.toISOString().slice(0, 10)}::date
        AND link.employee_principal_id <> ${context.principal.id}
      ON CONFLICT DO NOTHING
      RETURNING enrollment_id
    `);
    return result.rows.length > 0;
  }

  async findOwnDeadlineNotice(context: ExecutionContext, enrollmentId: string) {
    const result = await this.transaction.execute<{ contactPath: string; instructions: string; issuedAt: string }>(sql`
      SELECT notice.contact_path AS "contactPath", notice.employer_instructions AS instructions, notice.issued_at AS "issuedAt"
      FROM workforce.employee_enrollment_deadline_notices notice
      JOIN workforce.employee_enrollment_offers offer
        ON offer.organization_id = notice.organization_id AND offer.id = notice.enrollment_id
      JOIN workforce.employee_profile_account_links link
        ON link.organization_id = offer.organization_id AND link.employee_profile_id = offer.employee_profile_id
      WHERE notice.organization_id = ${context.organizationId}::uuid AND notice.enrollment_id = ${enrollmentId}::uuid
        AND link.employee_principal_id = ${context.principal.id} AND link.linked_at <= ${context.now}
        AND notice.issued_at <= ${context.now}
    `);
    const row = result.rows[0];
    return row && { ...row, issuedAt: new Date(row.issuedAt) };
  }

  async reportLifeEvent(context: ExecutionContext, input: ReportEmployeeEnrollmentLifeEventInput): Promise<EmployeeEnrollmentLifeEventReport | undefined> {
    const result = await this.transaction.execute<Readonly<EmployeeEnrollmentLifeEventReport>>(sql`
      WITH report AS (
        INSERT INTO workforce.employee_enrollment_life_events
          (organization_id, enrollment_id, event_code, occurred_on, reporting_deadline, evidence_requirements, reported_at)
        SELECT offer.organization_id, offer.id, rule."eventCode", ${input.occurredOn}::date,
          ${input.occurredOn}::date + rule."reportingWindowDays", rule."evidenceRequirements", ${context.now}
        FROM workforce.employee_enrollment_offers offer
        JOIN workforce.employee_profile_account_links link USING (organization_id, employee_profile_id)
        CROSS JOIN LATERAL jsonb_to_recordset(offer.life_event_rules)
          AS rule("eventCode" text, "reportingWindowDays" integer, "evidenceRequirements" text[])
        WHERE offer.organization_id = ${context.organizationId}::uuid AND offer.id = ${input.enrollmentId}::uuid
          AND link.employee_principal_id = ${context.principal.id} AND link.linked_at <= ${context.now}
          AND offer.published_at <= ${context.now} AND rule."eventCode" = ${input.eventCode}
        ON CONFLICT DO NOTHING
        RETURNING id, enrollment_id, event_code, occurred_on, reporting_deadline, evidence_requirements
      )
      SELECT ${lifeEventColumns} FROM report
    `);
    return result.rows[0];
  }

  async findOwnLifeEvent(context: ExecutionContext, reportId: string): Promise<EmployeeEnrollmentLifeEventReport | undefined> {
    const result = await this.transaction.execute<Readonly<EmployeeEnrollmentLifeEventReport>>(sql`
      SELECT ${lifeEventColumns}
      FROM workforce.employee_enrollment_life_events report
      JOIN workforce.employee_enrollment_offers offer
        ON offer.organization_id = report.organization_id AND offer.id = report.enrollment_id
      JOIN workforce.employee_profile_account_links link
        ON link.organization_id = offer.organization_id AND link.employee_profile_id = offer.employee_profile_id
      WHERE report.organization_id = ${context.organizationId}::uuid AND report.id = ${reportId}::uuid
        AND link.employee_principal_id = ${context.principal.id} AND link.linked_at <= ${context.now}
    `);
    return result.rows[0];
  }

  async elect(context: ExecutionContext, input: SubmitEmployeeEnrollmentElectionInput): Promise<EmployeeEnrollmentElection | undefined> {
    const result = await this.transaction.execute<ElectionReceiptRow>(sql`
      WITH election AS (
        INSERT INTO workforce.employee_enrollment_elections (organization_id, enrollment_id, option_code, submitted_at)
        SELECT offer.organization_id, offer.id, ${input.optionCode}, ${context.now}
        FROM workforce.employee_enrollment_offers offer
        JOIN workforce.employee_profile_account_links link USING (organization_id, employee_profile_id)
        WHERE offer.organization_id = ${context.organizationId}::uuid AND offer.id = ${input.enrollmentId}::uuid
          AND link.employee_principal_id = ${context.principal.id} AND link.linked_at <= ${context.now}
          AND offer.published_at <= ${context.now} AND offer.election_effective_on IS NOT NULL
          AND ${context.now.toISOString().slice(0, 10)}::date BETWEEN offer.opens_on AND offer.election_deadline
          AND offer.options @> ${JSON.stringify([{ code: input.optionCode }])}::jsonb
        ON CONFLICT DO NOTHING
        RETURNING organization_id, enrollment_id, id, option_code, submitted_at
      )
      SELECT ${electionReceiptColumns}
      FROM election
      JOIN workforce.employee_enrollment_offers offer
        ON offer.organization_id = election.organization_id AND offer.id = election.enrollment_id
    `);
    const row = result.rows[0];
    return row && { ...row, submittedAt: new Date(row.submittedAt) };
  }

  async requestElectionCorrection(context: ExecutionContext, input: RequestEmployeeEnrollmentElectionCorrectionInput): Promise<boolean> {
    const result = await this.transaction.execute(sql`
      INSERT INTO workforce.employee_enrollment_election_corrections
        (organization_id, election_id, required_information, response_deadline, requested_at, requested_by)
      SELECT election.organization_id, election.id, ${input.requiredInformation},
        ${input.responseDeadline ?? null}::date, ${context.now}, ${context.principal.id}
      ${electionSource}
      WHERE election.organization_id = ${context.organizationId}::uuid AND election.id = ${input.electionId}::uuid
        AND election.submitted_at <= ${context.now} AND link.employee_principal_id <> ${context.principal.id}
        AND (${electionNeedsConfirmation})
      ON CONFLICT DO NOTHING
      RETURNING election_id
    `);
    return result.rows.length > 0;
  }

  async findOwnElectionCorrection(context: ExecutionContext, electionId: string): Promise<EmployeeEnrollmentElectionCorrectionView | undefined> {
    const result = await this.transaction.execute<ElectionReceiptRow & {
      requiredInformation: string | null;
      responseDeadline: string | null;
    }>(sql`
      SELECT ${electionReceiptColumns}, correction.required_information AS "requiredInformation",
        correction.response_deadline::text AS "responseDeadline"
      ${electionSource}
      LEFT JOIN workforce.employee_enrollment_election_corrections correction
        ON correction.organization_id = election.organization_id AND correction.election_id = election.id
      WHERE ${ownElectionPredicate(context, electionId)}
    `);
    if (!result.rows[0]) return undefined;
    const { requiredInformation, responseDeadline, submittedAt, ...election } = result.rows[0];
    const originalElection = { ...election, submittedAt: new Date(submittedAt) };
    if (requiredInformation === null) return { originalElection };
    return {
      originalElection,
      correction: {
        status: 'correction_requested', requiredInformation,
        ...(responseDeadline === null ? {} : { responseDeadline }),
      },
    };
  }

  async findOwnElection(context: ExecutionContext, electionId: string): Promise<EmployeeEnrollmentElection | undefined> {
    const result = await this.transaction.execute<ElectionReceiptRow>(sql`
      SELECT ${electionReceiptColumns}
      ${electionSource}
      WHERE ${ownElectionPredicate(context, electionId)}
    `);
    const row = result.rows[0];
    return row && { ...row, submittedAt: new Date(row.submittedAt) };
  }
}
