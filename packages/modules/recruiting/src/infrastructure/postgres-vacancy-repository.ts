import { randomUUID } from 'node:crypto';
import { sql } from 'drizzle-orm';
import type { DatabaseTransaction } from '@wyatt/db';
import type { OrganizationId } from '@wyatt/kernel';
import type { Requisition } from '../contracts.ts';
import type { PublicationInput, PublishedVacancy, VacancyRepository } from '../application/vacancy-ports.js';
import { PostgresRequisitionRepository } from './postgres-requisition-repository.ts';

export class PostgresVacancyRepository implements VacancyRepository {
  private readonly requisitions: PostgresRequisitionRepository;

  constructor(private readonly transaction: DatabaseTransaction) {
    this.requisitions = new PostgresRequisitionRepository(transaction);
  }

  getRequisition(organizationId: OrganizationId, requisitionId: string): Promise<Requisition | undefined> {
    return this.requisitions.get(organizationId, requisitionId);
  }

  async publish(
    organizationId: OrganizationId,
    input: PublicationInput,
    publishedAt: Date,
  ): Promise<PublishedVacancy | undefined> {
    const result = await this.transaction.execute(sql`
      WITH inserted AS (
        INSERT INTO recruiting.vacancies (
          organization_id, id, requisition_id, essential_criteria, application_steps,
          application_route, access_needs_contact, published_at, closes_at
        )
        SELECT r.organization_id, ${randomUUID()}::uuid, r.id, ${JSON.stringify(input.essentialCriteria)}::jsonb,
          ${JSON.stringify(input.applicationSteps)}::jsonb, ${input.applicationRoute}, ${input.accessNeedsContact}, ${publishedAt},
          ${input.closesAt ?? null}
        FROM recruiting.requisitions r
        WHERE r.organization_id = ${organizationId}::uuid AND r.id = ${input.requisitionId}::uuid
        ON CONFLICT (organization_id, requisition_id) DO NOTHING
        RETURNING organization_id, id, requisition_id, essential_criteria, application_steps,
          application_route, access_needs_contact, published_at, closes_at
      )
      SELECT v.id, v.requisition_id, r.role_title, r.location, v.essential_criteria,
        v.application_steps, v.application_route, v.access_needs_contact, v.published_at, v.closes_at
      FROM inserted v
      JOIN recruiting.requisitions r
        ON r.organization_id = v.organization_id AND r.id = v.requisition_id
    `);
    const row = result.rows[0];
    return row ? toPublishedVacancy(row) : undefined;
  }

  async getPublished(organizationId: OrganizationId, vacancyId: string): Promise<PublishedVacancy | undefined> {
    const result = await this.transaction.execute(sql`
      SELECT v.id, v.requisition_id, r.role_title, r.location, v.essential_criteria,
        v.application_steps, v.application_route, v.access_needs_contact, v.published_at, v.closes_at
      FROM recruiting.vacancies v
      JOIN recruiting.requisitions r
        ON r.organization_id = v.organization_id AND r.id = v.requisition_id
      WHERE v.organization_id = ${organizationId}::uuid AND v.id = ${vacancyId}::uuid
    `);
    const row = result.rows[0];
    return row ? toPublishedVacancy(row) : undefined;
  }
}

function toPublishedVacancy(row: Record<string, unknown>): PublishedVacancy {
  return {
    id: String(row.id),
    requisitionId: String(row.requisition_id),
    roleTitle: String(row.role_title),
    location: String(row.location),
    essentialCriteria: toTextList(row.essential_criteria),
    applicationSteps: toTextList(row.application_steps),
    applicationRoute: String(row.application_route),
    accessNeedsContact: String(row.access_needs_contact),
    publishedAt: row.published_at instanceof Date ? row.published_at : new Date(String(row.published_at)),
    ...(row.closes_at == null ? {} : { closesAt: row.closes_at instanceof Date ? row.closes_at : new Date(String(row.closes_at)) }),
  };
}

function toTextList(value: unknown): readonly string[] {
  const parsed: unknown = typeof value === 'string' ? JSON.parse(value) : value;
  if (!Array.isArray(parsed) || !parsed.every((item) => typeof item === 'string')) {
    throw new Error('Published vacancy contains invalid candidate-visible text');
  }
  return parsed;
}
