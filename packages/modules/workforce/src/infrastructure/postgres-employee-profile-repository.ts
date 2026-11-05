import { sql } from 'drizzle-orm';
import type { DatabaseTransaction } from '@wyatt/db';
import type {
  CreateEmployeeProfileInput,
  EmployeeProfile,
  UpdateEmployeeProfileAssignmentInput,
  EmployeeProfileAssignmentHistory,
  CorrectEmployeeProfileInput,
  EmployeeProfileCorrectionRecord,
  EmployeeRetentionReviewInput,
  EmployeeRetentionReviewRecord,
  EmployeeProfileConflict,
  SubmitEmployeeProfileConflictInput,
  ScheduleFutureEmployeeAssignmentInput,
  FutureEmployeeAssignment,
} from '../index.js';
import type { EmployeeRetentionReviewRepository } from '../application/employee-retention-review.js';
import type { EmployeeProfileConflictRepository } from '../application/employee-profile-conflict.js';
import type { FutureEmployeeAssignmentRepository } from '../application/future-employee-assignment.js';
import type { EmployeeProfileRepository } from '../application/create-employee-profile.js';
import type { EmployeeProfileReader } from '../application/get-employee-profile.js';
import type { EmployeeOwnProfileReader } from '../application/get-own-employee-profile.js';
import type { EmployeeAssignmentRepository } from '../application/employee-assignment.js';
import type { EmployeeCorrectionRepository } from '../application/employee-correction.js';
import type {
  EmployeeProfileCorrectionDecision,
  EmployeeProfileCorrectionDecisionRepository,
  EmployeeProfileCorrectionRequestOutcome,
  EmployeeProfileCorrectionRequestRecord,
  EmployeeProfileCorrectionRequestReview,
  DecideEmployeeProfileCorrectionRequestInput,
  SubmitEmployeeProfileCorrectionRequestInput,
} from '../application/employee-profile-correction-request.js';

interface EmployeeProfileRow extends Record<string, unknown> {
  readonly id: string;
  readonly organizationId: string;
  readonly personId: string;
  readonly role: string;
  readonly managerId: string;
  readonly workLocation: string | null;
  readonly engagementCategory: string;
  readonly occupation: string;
  readonly jobTitle: string;
}

interface EmployeeProfileCorrectionRequestRow extends Record<string, unknown> {
  readonly id: string;
  readonly organizationId: string;
  readonly profileId: string;
  readonly employeePrincipalId: string;
  readonly field: EmployeeProfileCorrectionRequestRecord['field'];
  readonly proposedValue: string;
  readonly status: 'pending';
  readonly submittedAt: Date | string;
}

interface EmployeeProfileCorrectionRequestReviewRow extends Record<string, unknown> {
  readonly requestId: string;
  readonly profileId: string;
  readonly field: EmployeeProfileCorrectionRequestReview['field'];
  readonly proposedValue: string;
  readonly status: 'pending';
  readonly submittedAt: Date | string;
}

interface EmployeeProfileCorrectionDecisionRow extends Record<string, unknown> {
  readonly requestId: string;
  readonly profileId: string;
  readonly field: EmployeeProfileCorrectionDecision['field'];
  readonly proposedValue: string;
  readonly outcome: EmployeeProfileCorrectionDecision['outcome'];
  readonly reasons: readonly string[];
  readonly decidedAt: Date | string;
}

interface EmployeeProfileCorrectionRequestOutcomeRow extends Record<string, unknown> {
  readonly field: EmployeeProfileCorrectionRequestOutcome['field'];
  readonly proposedValue: string;
  readonly status: EmployeeProfileCorrectionRequestOutcome['status'];
  readonly reasons: readonly string[] | null;
}

function applyProfileCorrection(
  profile: EmployeeProfile,
  field: EmployeeProfileCorrectionDecision['field'],
  proposedValue: string,
): EmployeeProfile {
  switch (field) {
    case 'role': return { ...profile, role: proposedValue };
    case 'workLocation': return { ...profile, workLocation: proposedValue };
    case 'engagementCategory': return { ...profile, engagementCategory: proposedValue };
    case 'occupation': return { ...profile, occupation: proposedValue };
    case 'jobTitle': return { ...profile, jobTitle: proposedValue };
  }
}

function asDate(value: Date | string): Date {
  return value instanceof Date ? value : new Date(value);
}

interface EmployeeAssignmentHistoryRow extends Record<string, unknown> {
  readonly id: string;
  readonly profileId: string;
  readonly previousManagerId: string;
  readonly previousWorkLocation: string | null;
  readonly recordedAt: Date;
}

interface EmployeeProfileCorrectionRow extends Record<string, unknown> {
  readonly id: string;
  readonly profileId: string;
  readonly decisionDate: string;
  readonly previousProfile: EmployeeProfile;
  readonly correctedProfile: EmployeeProfile;
  readonly recordedAt: Date;
}
interface EmployeeProfileConflictRow extends Record<string, unknown> {
  readonly id: string;
  readonly profileId: string;
  readonly existingValues: EmployeeProfileConflict['existingValues'];
  readonly existingSource: string;
  readonly proposedValues: EmployeeProfileConflict['proposedValues'];
  readonly proposedSource: string;
  readonly recordedAt: Date;
}
interface FutureEmployeeAssignmentRow extends Record<string, unknown> {
  readonly id: string;
  readonly profileId: string;
  readonly effectiveDate: string;
  readonly managerId: string;
  readonly workLocation: string;
  readonly recordedAt: Date;
}

export class PostgresEmployeeProfileRepository implements
  EmployeeProfileRepository,
  EmployeeProfileReader,
  EmployeeOwnProfileReader,
  EmployeeProfileCorrectionDecisionRepository,
  EmployeeAssignmentRepository,
  EmployeeCorrectionRepository,
  EmployeeRetentionReviewRepository,
  EmployeeProfileConflictRepository,
  FutureEmployeeAssignmentRepository {
  constructor(private readonly transaction: DatabaseTransaction) {}

  async create(organizationId: string, input: CreateEmployeeProfileInput): Promise<EmployeeProfile> {
    const result = await this.transaction.execute<EmployeeProfileRow>(sql`
      INSERT INTO workforce.employee_profiles (
        organization_id, person_id, role, manager_id, work_location,
        engagement_category, occupation, job_title
      )
      VALUES (
        ${organizationId}, ${input.personId}, ${input.role}, ${input.managerId}, ${input.workLocation ?? null},
        ${input.engagementCategory}, ${input.occupation}, ${input.jobTitle}
      )
      RETURNING
        id, organization_id AS "organizationId", person_id AS "personId", role,
        manager_id AS "managerId", work_location AS "workLocation",
        engagement_category AS "engagementCategory", occupation, job_title AS "jobTitle"
    `);
    const profile = result.rows[0];
    if (!profile) throw new Error('Employee profile insert returned no row');
    return { ...profile, workLocation: profile.workLocation ?? undefined };
  }

  async findByPersonId(organizationId: string, personId: string): Promise<boolean> {
    const result = await this.transaction.execute<{ readonly exists: boolean }>(sql`
      SELECT EXISTS (
        SELECT 1
        FROM workforce.employee_profiles
        WHERE organization_id = ${organizationId} AND person_id = ${personId}
      ) AS "exists"
    `);
    return result.rows[0]?.exists ?? false;
  }

  async get(organizationId: string, profileId: string, asOf: Date): Promise<EmployeeProfile | undefined> {
    const asOfDate = asOf.toISOString().slice(0, 10);
    const result = await this.transaction.execute<EmployeeProfileRow>(sql`
      SELECT
        profile.id, profile.organization_id AS "organizationId", profile.person_id AS "personId", profile.role,
        COALESCE(future.manager_id, profile.manager_id) AS "managerId",
        COALESCE(future.work_location, profile.work_location) AS "workLocation",
        profile.engagement_category AS "engagementCategory", profile.occupation, profile.job_title AS "jobTitle"
      FROM workforce.employee_profiles AS profile
      LEFT JOIN LATERAL (
        SELECT manager_id, work_location
        FROM workforce.future_employee_assignments
        WHERE organization_id = profile.organization_id
          AND profile_id = profile.id
          AND effective_date <= ${asOfDate}::date
        ORDER BY effective_date DESC, recorded_at DESC, id DESC
        LIMIT 1
      ) AS future ON true
      WHERE profile.organization_id = ${organizationId} AND profile.id = ${profileId}
    `);
    const profile = result.rows[0];
    return profile ? { ...profile, workLocation: profile.workLocation ?? undefined } : undefined;
  }
  async getOwn(organizationId: string, principalId: string, asOf: Date): Promise<EmployeeProfile | undefined> {
    const linkedProfile = await this.transaction.execute<{ readonly profileId: string }>(sql`
      SELECT employee_profile_id AS "profileId"
      FROM workforce.employee_profile_account_links
      WHERE organization_id = ${organizationId}::uuid AND employee_principal_id = ${principalId}
    `);
    const profileId = linkedProfile.rows[0]?.profileId;
    return profileId ? this.get(organizationId, profileId, asOf) : undefined;
  }

  async submitRequest(
    organizationId: EmployeeProfileCorrectionRequestRecord['organizationId'],
    profile: EmployeeProfile,
    employeePrincipalId: EmployeeProfileCorrectionRequestRecord['employeePrincipalId'],
    input: SubmitEmployeeProfileCorrectionRequestInput,
    submittedAt: Date,
  ): Promise<EmployeeProfileCorrectionRequestRecord> {
    const result = await this.transaction.execute<EmployeeProfileCorrectionRequestRow>(sql`
      INSERT INTO workforce.employee_profile_correction_requests (
        organization_id, employee_profile_id, employee_principal_id, field, proposed_value, submitted_at
      )
      VALUES (
        ${organizationId}, ${profile.id}, ${employeePrincipalId}, ${input.field}, ${input.proposedValue}, ${submittedAt}
      )
      RETURNING
        id, organization_id AS "organizationId", employee_profile_id AS "profileId",
        employee_principal_id AS "employeePrincipalId", field, proposed_value AS "proposedValue",
        status, submitted_at AS "submittedAt"
    `);
    const request = result.rows[0];
    if (!request) throw new Error('Employee profile correction request insert returned no row');
    return { ...request, submittedAt: asDate(request.submittedAt) };
  }

  async listPendingRequests(
    organizationId: EmployeeProfileCorrectionRequestRecord['organizationId'],
    profileId: string,
  ): Promise<readonly EmployeeProfileCorrectionRequestReview[]> {
    const result = await this.transaction.execute<EmployeeProfileCorrectionRequestReviewRow>(sql`
      SELECT
        id AS "requestId", employee_profile_id AS "profileId", field,
        proposed_value AS "proposedValue", status, submitted_at AS "submittedAt"
      FROM workforce.employee_profile_correction_requests
      WHERE organization_id = ${organizationId} AND employee_profile_id = ${profileId} AND status = 'pending'
      ORDER BY submitted_at, id
    `);
    return result.rows.map((request) => ({ ...request, submittedAt: asDate(request.submittedAt) }));
  }

  async decideRequest(
    organizationId: EmployeeProfileCorrectionRequestRecord['organizationId'],
    input: DecideEmployeeProfileCorrectionRequestInput,
    decidedByPrincipalId: EmployeeProfileCorrectionRequestRecord['employeePrincipalId'],
    decidedAt: Date,
  ): Promise<EmployeeProfileCorrectionDecision | undefined> {
    return this.decideRequestWithReasons(
      organizationId,
      input.requestId,
      input.outcome,
      [input.reason],
      decidedByPrincipalId,
      decidedAt,
    );
  }

  async decideWorkflowRequest(
    organizationId: EmployeeProfileCorrectionRequestRecord['organizationId'],
    requestId: string,
    outcome: EmployeeProfileCorrectionDecision['outcome'],
    reasons: readonly string[],
    decidedByPrincipalId: EmployeeProfileCorrectionRequestRecord['employeePrincipalId'],
    decidedAt: Date,
  ): Promise<EmployeeProfileCorrectionDecision | undefined> {
    return this.decideRequestWithReasons(
      organizationId,
      requestId,
      outcome,
      reasons,
      decidedByPrincipalId,
      decidedAt,
    );
  }

  private async decideRequestWithReasons(
    organizationId: EmployeeProfileCorrectionRequestRecord['organizationId'],
    requestId: string,
    outcome: EmployeeProfileCorrectionDecision['outcome'],
    reasons: readonly string[],
    decidedByPrincipalId: EmployeeProfileCorrectionRequestRecord['employeePrincipalId'],
    decidedAt: Date,
  ): Promise<EmployeeProfileCorrectionDecision | undefined> {
    const requestResult = await this.transaction.execute<{
      readonly profileId: string;
      readonly field: EmployeeProfileCorrectionDecision['field'];
      readonly proposedValue: string;
    }>(sql`
      SELECT employee_profile_id AS "profileId", field, proposed_value AS "proposedValue"
      FROM workforce.employee_profile_correction_requests
      WHERE organization_id = ${organizationId}
        AND id = ${requestId}
        AND status = 'pending'
      FOR UPDATE
    `);
    const request = requestResult.rows[0];
    if (!request) return undefined;

    if (outcome === 'corrected') {
      const profileResult = await this.transaction.execute<EmployeeProfileRow>(sql`
        SELECT
          id, organization_id AS "organizationId", person_id AS "personId", role,
          manager_id AS "managerId", work_location AS "workLocation",
          engagement_category AS "engagementCategory", occupation, job_title AS "jobTitle"
        FROM workforce.employee_profiles
        WHERE organization_id = ${organizationId} AND id = ${request.profileId}
        FOR UPDATE
      `);
      const profileRow = profileResult.rows[0];
      if (!profileRow) throw new Error('Employee correction request refers to a missing profile');
      const previousProfile: EmployeeProfile = {
        ...profileRow,
        workLocation: profileRow.workLocation ?? undefined,
      };
      const correctedProfile = applyProfileCorrection(previousProfile, request.field, request.proposedValue);
      await this.transaction.execute(sql`
        INSERT INTO workforce.employee_profile_corrections (
          organization_id, profile_id, decision_date, previous_profile, corrected_profile
        )
        VALUES (
          ${organizationId}, ${request.profileId}, ${decidedAt.toISOString().slice(0, 10)}::date,
          ${JSON.stringify(previousProfile)}::jsonb, ${JSON.stringify(correctedProfile)}::jsonb
        )
      `);
      const updatedProfile = await this.transaction.execute<{ readonly id: string }>(sql`
        UPDATE workforce.employee_profiles
        SET person_id = ${correctedProfile.personId}, role = ${correctedProfile.role},
          manager_id = ${correctedProfile.managerId}, work_location = ${correctedProfile.workLocation ?? null},
          engagement_category = ${correctedProfile.engagementCategory}, occupation = ${correctedProfile.occupation},
          job_title = ${correctedProfile.jobTitle}
        WHERE organization_id = ${organizationId} AND id = ${request.profileId}
        RETURNING id
      `);
      if (!updatedProfile.rows[0]) throw new Error('Employee profile correction did not update its profile');
    }

    const decisionResult = await this.transaction.execute<EmployeeProfileCorrectionDecisionRow>(sql`
      UPDATE workforce.employee_profile_correction_requests
      SET status = ${outcome}, decision_reasons = ARRAY[${sql.join(reasons.map((reason) => sql`${reason}`), sql`, `)}]::text[],
        decided_by_principal_id = ${decidedByPrincipalId}, decided_at = ${decidedAt}
      WHERE organization_id = ${organizationId} AND id = ${requestId} AND status = 'pending'
      RETURNING
        id AS "requestId", employee_profile_id AS "profileId", field,
        proposed_value AS "proposedValue", status AS outcome,
        decision_reasons AS reasons, decided_at AS "decidedAt"
    `);
    const decision = decisionResult.rows[0];
    if (!decision) throw new Error('Employee correction request was no longer pending after locking');
    return { ...decision, decidedAt: asDate(decision.decidedAt) };
  }

  async getOwnRequestOutcome(
    organizationId: EmployeeProfileCorrectionRequestRecord['organizationId'],
    profileId: string,
    employeePrincipalId: EmployeeProfileCorrectionRequestRecord['employeePrincipalId'],
    requestId: string,
  ): Promise<EmployeeProfileCorrectionRequestOutcome | undefined> {
    const result = await this.transaction.execute<EmployeeProfileCorrectionRequestOutcomeRow>(sql`
      SELECT field, proposed_value AS "proposedValue", status, decision_reasons AS reasons
      FROM workforce.employee_profile_correction_requests
      WHERE organization_id = ${organizationId}
        AND employee_profile_id = ${profileId}
        AND employee_principal_id = ${employeePrincipalId}
        AND id = ${requestId}
    `);
    return result.rows[0] ? { ...result.rows[0], reasons: result.rows[0].reasons ?? [] } : undefined;
  }

  async update(organizationId: string, input: UpdateEmployeeProfileAssignmentInput): Promise<EmployeeProfile | undefined> {
    const previousResult = await this.transaction.execute<EmployeeProfileRow>(sql`
      SELECT
        id, organization_id AS "organizationId", person_id AS "personId", role,
        manager_id AS "managerId", work_location AS "workLocation",
        engagement_category AS "engagementCategory", occupation, job_title AS "jobTitle"
      FROM workforce.employee_profiles
      WHERE organization_id = ${organizationId} AND id = ${input.profileId}
      FOR UPDATE
    `);
    const previous = previousResult.rows[0];
    if (!previous) return undefined;

    await this.transaction.execute(sql`
      INSERT INTO workforce.employee_assignment_history (
        organization_id, profile_id, previous_manager_id, previous_work_location
      )
      VALUES (${organizationId}, ${input.profileId}, ${previous.managerId}, ${previous.workLocation})
    `);

    const updatedResult = await this.transaction.execute<EmployeeProfileRow>(sql`
      UPDATE workforce.employee_profiles
      SET manager_id = ${input.managerId}, work_location = ${input.workLocation}
      WHERE organization_id = ${organizationId} AND id = ${input.profileId}
      RETURNING
        id, organization_id AS "organizationId", person_id AS "personId", role,
        manager_id AS "managerId", work_location AS "workLocation",
        engagement_category AS "engagementCategory", occupation, job_title AS "jobTitle"
    `);
    const updated = updatedResult.rows[0];
    if (!updated) throw new Error('Employee profile assignment update returned no row');
    return { ...updated, workLocation: updated.workLocation ?? undefined };
  }

  async listAssignmentHistory(organizationId: string, profileId: string): Promise<readonly EmployeeProfileAssignmentHistory[]> {
    const result = await this.transaction.execute<EmployeeAssignmentHistoryRow>(sql`
      SELECT
        id, profile_id AS "profileId", previous_manager_id AS "previousManagerId",
        previous_work_location AS "previousWorkLocation", recorded_at AS "recordedAt"
      FROM workforce.employee_assignment_history
      WHERE organization_id = ${organizationId} AND profile_id = ${profileId}
      ORDER BY recorded_at, id
    `);
    return result.rows.map((entry) => ({
      ...entry,
      previousWorkLocation: entry.previousWorkLocation ?? undefined,
    }));
  }

  async correct(organizationId: string, input: CorrectEmployeeProfileInput): Promise<EmployeeProfile | undefined> {
    const previousResult = await this.transaction.execute<EmployeeProfileRow>(sql`
      SELECT
        id, organization_id AS "organizationId", person_id AS "personId", role,
        manager_id AS "managerId", work_location AS "workLocation",
        engagement_category AS "engagementCategory", occupation, job_title AS "jobTitle"
      FROM workforce.employee_profiles
      WHERE organization_id = ${organizationId} AND id = ${input.profileId}
      FOR UPDATE
    `);
    const previousRow = previousResult.rows[0];
    if (!previousRow) return undefined;
    const previousProfile: EmployeeProfile = {
      ...previousRow,
      workLocation: previousRow.workLocation ?? undefined,
    };
    const correctedProfile: EmployeeProfile = {
      id: previousProfile.id,
      organizationId,
      ...input.correctedProfile,
      workLocation: input.correctedProfile.workLocation ?? undefined,
    };

    await this.transaction.execute(sql`
      INSERT INTO workforce.employee_profile_corrections (
        organization_id, profile_id, decision_date, previous_profile, corrected_profile
      )
      VALUES (
        ${organizationId}, ${input.profileId}, ${input.decisionDate}::date,
        ${JSON.stringify(previousProfile)}::jsonb, ${JSON.stringify(correctedProfile)}::jsonb
      )
    `);

    const correctedResult = await this.transaction.execute<EmployeeProfileRow>(sql`
      UPDATE workforce.employee_profiles
      SET person_id = ${correctedProfile.personId}, role = ${correctedProfile.role},
        manager_id = ${correctedProfile.managerId}, work_location = ${correctedProfile.workLocation ?? null},
        engagement_category = ${correctedProfile.engagementCategory}, occupation = ${correctedProfile.occupation},
        job_title = ${correctedProfile.jobTitle}
      WHERE organization_id = ${organizationId} AND id = ${input.profileId}
      RETURNING
        id, organization_id AS "organizationId", person_id AS "personId", role,
        manager_id AS "managerId", work_location AS "workLocation",
        engagement_category AS "engagementCategory", occupation, job_title AS "jobTitle"
    `);
    const corrected = correctedResult.rows[0];
    if (!corrected) throw new Error('Employee profile correction returned no row');
    return { ...corrected, workLocation: corrected.workLocation ?? undefined };
  }

  async listCorrectionHistory(
    organizationId: string,
    profileId: string,
  ): Promise<readonly EmployeeProfileCorrectionRecord[]> {
    const result = await this.transaction.execute<EmployeeProfileCorrectionRow>(sql`
      SELECT
        id, profile_id AS "profileId", decision_date::text AS "decisionDate",
        previous_profile AS "previousProfile", corrected_profile AS "correctedProfile",
        recorded_at AS "recordedAt"
      FROM workforce.employee_profile_corrections
      WHERE organization_id = ${organizationId} AND profile_id = ${profileId}
      ORDER BY recorded_at, id
    `);
    return result.rows;
  }

  async recordReview(organizationId: string, input: EmployeeRetentionReviewInput): Promise<EmployeeRetentionReviewRecord | undefined> {
    const profile = await this.transaction.execute<{ readonly id: string }>(sql`
      SELECT id
      FROM workforce.employee_profiles
      WHERE organization_id = ${organizationId} AND id = ${input.profileId}
    `);
    if (!profile.rows[0]) return undefined;

    const result = await this.transaction.execute<{
      readonly id: string;
      readonly profileId: string;
      readonly reviewDate: string;
      readonly retentionBasis: string;
      readonly reviewOutcome: string;
      readonly recordedAt: Date;
    }>(sql`
      INSERT INTO workforce.employee_retention_reviews (
        organization_id, profile_id, review_date, retention_basis, review_outcome
      )
      VALUES (
        ${organizationId}, ${input.profileId}, ${input.reviewDate}::date,
        ${input.retentionBasis}, ${input.reviewOutcome}
      )
      RETURNING
        id, profile_id AS "profileId", review_date::text AS "reviewDate",
        retention_basis AS "retentionBasis", review_outcome AS "reviewOutcome",
        recorded_at AS "recordedAt"
    `);
    return result.rows[0];
  }
  async submit(organizationId: string, input: SubmitEmployeeProfileConflictInput): Promise<EmployeeProfileConflict | undefined> {
    const profile = await this.transaction.execute<{ readonly managerId: string; readonly workLocation: string | null }>(sql`
      SELECT manager_id AS "managerId", work_location AS "workLocation"
      FROM workforce.employee_profiles
      WHERE organization_id = ${organizationId} AND id = ${input.profileId}
    `);
    const current = profile.rows[0];
    if (!current
      || current.managerId !== input.existingValues.managerId
      || (current.workLocation ?? '') !== input.existingValues.workLocation
      || (current.managerId === input.proposedValues.managerId
        && (current.workLocation ?? '') === input.proposedValues.workLocation)) {
      return undefined;
    }

    const result = await this.transaction.execute<EmployeeProfileConflictRow>(sql`
      INSERT INTO workforce.employee_profile_conflicts (
        organization_id, profile_id, existing_values, existing_source,
        proposed_values, proposed_source
      )
      VALUES (
        ${organizationId}, ${input.profileId}, ${JSON.stringify(input.existingValues)}::jsonb,
        ${input.existingSource}, ${JSON.stringify(input.proposedValues)}::jsonb, ${input.proposedSource}
      )
      RETURNING
        id, profile_id AS "profileId", existing_values AS "existingValues",
        existing_source AS "existingSource", proposed_values AS "proposedValues",
        proposed_source AS "proposedSource", recorded_at AS "recordedAt"
    `);
    return result.rows[0];
  }

  async getConflict(organizationId: string, conflictId: string): Promise<EmployeeProfileConflict | undefined> {
    const result = await this.transaction.execute<EmployeeProfileConflictRow>(sql`
      SELECT
        id, profile_id AS "profileId", existing_values AS "existingValues",
        existing_source AS "existingSource", proposed_values AS "proposedValues",
        proposed_source AS "proposedSource", recorded_at AS "recordedAt"
      FROM workforce.employee_profile_conflicts
      WHERE organization_id = ${organizationId} AND id = ${conflictId}
    `);
    return result.rows[0];
  }
  async schedule(organizationId: string, input: ScheduleFutureEmployeeAssignmentInput): Promise<FutureEmployeeAssignment | undefined> {
    const result = await this.transaction.execute<FutureEmployeeAssignmentRow>(sql`
      INSERT INTO workforce.future_employee_assignments (
        organization_id, profile_id, effective_date, manager_id, work_location
      )
      SELECT ${organizationId}, profile.id, ${input.effectiveDate}::date, ${input.managerId}, ${input.workLocation}
      FROM workforce.employee_profiles AS profile
      WHERE profile.organization_id = ${organizationId} AND profile.id = ${input.profileId}
      RETURNING
        id, profile_id AS "profileId", effective_date::text AS "effectiveDate",
        manager_id AS "managerId", work_location AS "workLocation", recorded_at AS "recordedAt"
    `);
    return result.rows[0];
  }

  async list(organizationId: string, profileId: string): Promise<readonly FutureEmployeeAssignment[]> {
    const result = await this.transaction.execute<FutureEmployeeAssignmentRow>(sql`
      SELECT
        id, profile_id AS "profileId", effective_date::text AS "effectiveDate",
        manager_id AS "managerId", work_location AS "workLocation", recorded_at AS "recordedAt"
      FROM workforce.future_employee_assignments
      WHERE organization_id = ${organizationId} AND profile_id = ${profileId}
      ORDER BY effective_date, recorded_at, id
    `);
    return result.rows;
  }
}
