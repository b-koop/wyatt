import { randomUUID } from 'node:crypto';
import { sql } from 'drizzle-orm';
import type { DatabaseTransaction } from '@wyatt/db';
import type { OrganizationId } from '@wyatt/kernel';
import type { PublishedVacancy } from '../application/vacancy-ports.js';
import type { ShortlistDecision, ShortlistDecisionInput, ShortlistRepository } from '../application/shortlist-ports.js';
import { PostgresVacancyRepository } from './postgres-vacancy-repository.ts';

export class PostgresShortlistRepository implements ShortlistRepository {
  private readonly vacancies: PostgresVacancyRepository;

  constructor(private readonly transaction: DatabaseTransaction) {
    this.vacancies = new PostgresVacancyRepository(transaction);
  }

  getPublishedVacancy(organizationId: OrganizationId, vacancyId: string): Promise<PublishedVacancy | undefined> {
    return this.vacancies.getPublished(organizationId, vacancyId);
  }

  async getDecision(organizationId: OrganizationId, decisionId: string): Promise<ShortlistDecision | undefined> {
    const result = await this.transaction.execute(sql`
      SELECT id, organization_id, vacancy_id, application_id, decision, reason, criteria, evidence, recorded_at
      FROM recruiting.shortlist_decisions
      WHERE organization_id = ${organizationId}::uuid AND id = ${decisionId}::uuid
    `);
    const row = result.rows[0];
    return row ? toShortlistDecision(row) : undefined;
  }

  async recordDecision(
    organizationId: OrganizationId,
    input: ShortlistDecisionInput,
    criteria: readonly string[],
    recordedAt: Date,
  ): Promise<ShortlistDecision> {
    const result = await this.transaction.execute(sql`
      INSERT INTO recruiting.shortlist_decisions (
        organization_id, id, vacancy_id, application_id, decision, reason, criteria, evidence, recorded_at
      ) VALUES (
        ${organizationId}::uuid, ${randomUUID()}::uuid, ${input.vacancyId}::uuid, ${input.applicationId}::uuid,
        ${input.decision}, ${input.reason}, ${JSON.stringify(criteria)}::jsonb, ${JSON.stringify(input.evidence)}::jsonb, ${recordedAt}
      )
      RETURNING id, organization_id, vacancy_id, application_id, decision, reason, criteria, evidence, recorded_at
    `);
    const row = result.rows[0];
    if (!row) throw new Error('Recorded shortlist decision was not returned by PostgreSQL');
    return toShortlistDecision(row);
  }
}

function toShortlistDecision(row: Record<string, unknown>): ShortlistDecision {
  return {
    id: String(row.id),
    organizationId: String(row.organization_id) as OrganizationId,
    vacancyId: String(row.vacancy_id),
    applicationId: String(row.application_id),
    decision: row.decision === 'shortlisted' ? 'shortlisted' : 'not_shortlisted',
    reason: String(row.reason),
    criteria: toTextList(row.criteria),
    evidence: toEvidenceList(row.evidence),
    recordedAt: row.recorded_at instanceof Date ? row.recorded_at : new Date(String(row.recorded_at)),
  };
}

function toTextList(value: unknown): readonly string[] {
  const parsed: unknown = typeof value === 'string' ? JSON.parse(value) : value;
  if (!Array.isArray(parsed) || !parsed.every((item) => typeof item === 'string')) {
    throw new Error('Shortlist decision contains invalid vacancy criteria');
  }
  return parsed;
}

function toEvidenceList(value: unknown): ShortlistDecisionInput['evidence'] {
  const parsed: unknown = typeof value === 'string' ? JSON.parse(value) : value;
  if (!Array.isArray(parsed) || !parsed.every(isEvidence)) {
    throw new Error('Shortlist decision contains invalid job-related evidence');
  }
  return parsed;
}

function isEvidence(value: unknown): value is ShortlistDecisionInput['evidence'][number] {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return false;
  const record = value as Record<string, unknown>;
  return typeof record.criterion === 'string' && typeof record.evidence === 'string';
}
