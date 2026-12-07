import { randomUUID } from 'node:crypto';
import { sql } from 'drizzle-orm';
import type { DatabaseTransaction } from '@wyatt/db';
import type { OrganizationId, PrincipalId } from '@wyatt/kernel';
import type {
  AccommodationAssignment,
  AccommodationAssignmentInput,
  AccommodationRequest,
  AccommodationRequestInput,
  AccommodationRepository,
  AccommodationResponse,
} from '../application/accommodation-ports.js';

export class PostgresAccommodationRepository implements AccommodationRepository {
  constructor(private readonly transaction: DatabaseTransaction) {}

  async hasVacancy(organizationId: OrganizationId, vacancyId: string): Promise<boolean> {
    const result = await this.transaction.execute(sql`
      SELECT id FROM recruiting.vacancies
      WHERE organization_id = ${organizationId}::uuid AND id = ${vacancyId}::uuid
    `);
    return result.rows.length > 0;
  }

  async assignCoordinator(
    organizationId: OrganizationId,
    assignedByPrincipalId: PrincipalId,
    input: AccommodationAssignmentInput,
    assignedAt: Date,
  ): Promise<AccommodationAssignment> {
    const result = await this.transaction.execute(sql`
      INSERT INTO recruiting.accommodation_assignments (
        organization_id, application_id, vacancy_id, candidate_principal_id,
        coordinator_principal_id, assigned_by_principal_id, assigned_at
      ) VALUES (
        ${organizationId}::uuid, ${input.applicationId}::uuid, ${input.vacancyId}::uuid,
        ${input.candidatePrincipalId}::uuid, ${input.coordinatorPrincipalId}::uuid,
        ${assignedByPrincipalId}::uuid, ${assignedAt}
      )
      RETURNING organization_id, application_id, vacancy_id, candidate_principal_id,
        coordinator_principal_id, assigned_by_principal_id, assigned_at
    `);
    const row = result.rows[0];
    if (!row) throw new Error('Accommodation coordinator assignment was not returned by PostgreSQL');
    return toAccommodationAssignment(row);
  }

  async getAssignmentForCandidate(
    organizationId: OrganizationId,
    applicationId: string,
    candidatePrincipalId: PrincipalId,
  ): Promise<AccommodationAssignment | undefined> {
    const result = await this.transaction.execute(sql`
      SELECT organization_id, application_id, vacancy_id, candidate_principal_id,
        coordinator_principal_id, assigned_by_principal_id, assigned_at
      FROM recruiting.accommodation_assignments
      WHERE organization_id = ${organizationId}::uuid
        AND application_id = ${applicationId}::uuid
        AND candidate_principal_id = ${candidatePrincipalId}::uuid
    `);
    const row = result.rows[0];
    return row ? toAccommodationAssignment(row) : undefined;
  }

  async submitRequest(
    organizationId: OrganizationId,
    requesterPrincipalId: PrincipalId,
    assignment: AccommodationAssignment,
    input: AccommodationRequestInput,
    receivedAt: Date,
  ): Promise<AccommodationRequest> {
    const result = await this.transaction.execute(sql`
      INSERT INTO recruiting.accommodation_requests (
        organization_id, id, vacancy_id, application_id, requester_principal_id,
        coordinator_principal_id, requested_adjustment, selection_logistics, received_at
      ) VALUES (
        ${organizationId}::uuid, ${randomUUID()}::uuid, ${input.vacancyId}::uuid, ${input.applicationId}::uuid,
        ${requesterPrincipalId}::uuid, ${assignment.coordinatorPrincipalId}::uuid,
        ${input.requestedAdjustment}, ${input.selectionLogistics}, ${receivedAt}
      )
      RETURNING id, organization_id, vacancy_id, application_id, requester_principal_id,
        coordinator_principal_id, requested_adjustment, selection_logistics, received_at
    `);
    const row = result.rows[0];
    if (!row) throw new Error('Submitted accommodation request was not returned by PostgreSQL');
    return toAccommodationRequest(row);
  }

  async getRequest(organizationId: OrganizationId, requestId: string): Promise<AccommodationRequest | undefined> {
    const result = await this.transaction.execute(sql`
      SELECT id, organization_id, vacancy_id, application_id, requester_principal_id,
        coordinator_principal_id, requested_adjustment, selection_logistics, received_at
      FROM recruiting.accommodation_requests
      WHERE organization_id = ${organizationId}::uuid AND id = ${requestId}::uuid
    `);
    const row = result.rows[0];
    return row ? toAccommodationRequest(row) : undefined;
  }

  async respondToRequest(
    organizationId: OrganizationId,
    requestId: string,
    coordinatorPrincipalId: PrincipalId,
    message: string,
    respondedAt: Date,
  ): Promise<AccommodationResponse | undefined> {
    const result = await this.transaction.execute(sql`
      UPDATE recruiting.accommodation_requests
      SET response_message = ${message},
        response_coordinator_principal_id = ${coordinatorPrincipalId}::uuid,
        response_responded_at = ${respondedAt}
      WHERE organization_id = ${organizationId}::uuid
        AND id = ${requestId}::uuid
        AND coordinator_principal_id = ${coordinatorPrincipalId}::uuid
        AND response_message IS NULL
      RETURNING id, response_message, response_coordinator_principal_id, response_responded_at
    `);
    const row = result.rows[0];
    return row ? toAccommodationResponse(row) : undefined;
  }

  async getResponseForCandidate(
    organizationId: OrganizationId,
    requestId: string,
    requesterPrincipalId: PrincipalId,

  ): Promise<AccommodationResponse | undefined> {
    const result = await this.transaction.execute(sql`
      SELECT id, response_message, response_coordinator_principal_id, response_responded_at
      FROM recruiting.accommodation_requests
      WHERE organization_id = ${organizationId}::uuid
        AND id = ${requestId}::uuid
        AND requester_principal_id = ${requesterPrincipalId}::uuid
        AND response_message IS NOT NULL
    `);
    const row = result.rows[0];
    return row ? toAccommodationResponse(row) : undefined;
  }
}

function toAccommodationAssignment(row: Record<string, unknown>): AccommodationAssignment {
  return {
    organizationId: String(row.organization_id) as OrganizationId,
    applicationId: String(row.application_id),
    vacancyId: String(row.vacancy_id),
    candidatePrincipalId: String(row.candidate_principal_id),
    coordinatorPrincipalId: String(row.coordinator_principal_id),
    assignedByPrincipalId: String(row.assigned_by_principal_id) as PrincipalId,
    assignedAt: row.assigned_at instanceof Date ? row.assigned_at : new Date(String(row.assigned_at)),
  };
}

function toAccommodationRequest(row: Record<string, unknown>): AccommodationRequest {
  const requesterPrincipalId = row.requester_principal_id;
  return {
    id: String(row.id),
    organizationId: String(row.organization_id) as OrganizationId,
    vacancyId: String(row.vacancy_id),
    applicationId: String(row.application_id),
    ...(typeof requesterPrincipalId === 'string' ? { requesterPrincipalId: requesterPrincipalId as PrincipalId } : {}),
    coordinatorPrincipalId: String(row.coordinator_principal_id) as PrincipalId,
    requestedAdjustment: String(row.requested_adjustment),
    selectionLogistics: String(row.selection_logistics),
    receivedAt: row.received_at instanceof Date ? row.received_at : new Date(String(row.received_at)),
  };
}
function toAccommodationResponse(row: Record<string, unknown>): AccommodationResponse {
  return {
    requestId: String(row.id),
    message: String(row.response_message),
    coordinatorPrincipalId: String(row.response_coordinator_principal_id) as PrincipalId,
    respondedAt: row.response_responded_at instanceof Date
      ? row.response_responded_at
      : new Date(String(row.response_responded_at)),
  };
}
