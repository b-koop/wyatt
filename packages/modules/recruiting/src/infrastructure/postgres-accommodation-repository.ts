import { randomUUID } from 'node:crypto';
import { sql } from 'drizzle-orm';
import type { DatabaseTransaction } from '@wyatt/db';
import type { OrganizationId, PrincipalId } from '@wyatt/kernel';
import type { AccommodationRequest, AccommodationRequestInput, AccommodationRepository } from '../application/accommodation-ports.js';

export class PostgresAccommodationRepository implements AccommodationRepository {
  constructor(private readonly transaction: DatabaseTransaction) {}

  async hasVacancy(organizationId: OrganizationId, vacancyId: string): Promise<boolean> {
    const result = await this.transaction.execute(sql`
      SELECT id FROM recruiting.vacancies
      WHERE organization_id = ${organizationId}::uuid AND id = ${vacancyId}::uuid
    `);
    return result.rows.length > 0;
  }

  async submitRequest(
    organizationId: OrganizationId,
    coordinatorPrincipalId: PrincipalId,
    input: AccommodationRequestInput,
    receivedAt: Date,
  ): Promise<AccommodationRequest> {
    const result = await this.transaction.execute(sql`
      INSERT INTO recruiting.accommodation_requests (
        organization_id, id, vacancy_id, application_id, coordinator_principal_id,
        requested_adjustment, selection_logistics, received_at
      ) VALUES (
        ${organizationId}::uuid, ${randomUUID()}::uuid, ${input.vacancyId}::uuid, ${input.applicationId}::uuid,
        ${coordinatorPrincipalId}::uuid, ${input.requestedAdjustment}, ${input.selectionLogistics}, ${receivedAt}
      )
      RETURNING id, organization_id, vacancy_id, application_id, coordinator_principal_id,
        requested_adjustment, selection_logistics, received_at
    `);
    const row = result.rows[0];
    if (!row) throw new Error('Submitted accommodation request was not returned by PostgreSQL');
    return toAccommodationRequest(row);
  }

  async getRequest(organizationId: OrganizationId, requestId: string): Promise<AccommodationRequest | undefined> {
    const result = await this.transaction.execute(sql`
      SELECT id, organization_id, vacancy_id, application_id, coordinator_principal_id,
        requested_adjustment, selection_logistics, received_at
      FROM recruiting.accommodation_requests
      WHERE organization_id = ${organizationId}::uuid AND id = ${requestId}::uuid
    `);
    const row = result.rows[0];
    return row ? toAccommodationRequest(row) : undefined;
  }
}

function toAccommodationRequest(row: Record<string, unknown>): AccommodationRequest {
  return {
    id: String(row.id),
    organizationId: String(row.organization_id) as OrganizationId,
    vacancyId: String(row.vacancy_id),
    applicationId: String(row.application_id),
    coordinatorPrincipalId: String(row.coordinator_principal_id) as PrincipalId,
    requestedAdjustment: String(row.requested_adjustment),
    selectionLogistics: String(row.selection_logistics),
    receivedAt: row.received_at instanceof Date ? row.received_at : new Date(String(row.received_at)),
  };
}
