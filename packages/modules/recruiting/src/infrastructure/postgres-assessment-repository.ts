import { randomUUID } from 'node:crypto';
import { sql } from 'drizzle-orm';
import type { DatabaseTransaction } from '@wyatt/db';
import type { OrganizationId } from '@wyatt/kernel';
import type { PublishedVacancy } from '../application/vacancy-ports.js';
import type { AssessmentDecision, AssessmentDecisionInput, AssessmentRepository } from '../application/assessment-ports.js';
import { PostgresVacancyRepository } from './postgres-vacancy-repository.ts';

export class PostgresAssessmentRepository implements AssessmentRepository {
  private readonly vacancies: PostgresVacancyRepository;

  constructor(private readonly transaction: DatabaseTransaction) {
    this.vacancies = new PostgresVacancyRepository(transaction);
  }

  getPublishedVacancy(organizationId: OrganizationId, vacancyId: string): Promise<PublishedVacancy | undefined> {
    return this.vacancies.getPublished(organizationId, vacancyId);
  }

  async recordOutcome(
    organizationId: OrganizationId,
    input: AssessmentDecisionInput,
    criteria: readonly string[],
    recordedAt: Date,
  ): Promise<AssessmentDecision> {
    const result = await this.transaction.execute(sql`
      INSERT INTO recruiting.assessment_decisions (
        organization_id, id, vacancy_id, application_id, outcome, criteria, evidence, required_reviewer_id, recorded_at
      ) VALUES (
        ${organizationId}::uuid, ${randomUUID()}::uuid, ${input.vacancyId}::uuid, ${input.applicationId}::uuid,
        ${input.outcome}, ${JSON.stringify(criteria)}::jsonb, ${JSON.stringify(input.evidence)}::jsonb,
        ${input.requiredReviewerId ?? null}, ${recordedAt}
      )
      RETURNING id, organization_id, vacancy_id, application_id, outcome, criteria, evidence, required_reviewer_id, recorded_at
    `);
    const row = result.rows[0];
    if (!row) throw new Error('Recorded assessment outcome was not returned by PostgreSQL');
    return toAssessmentDecision(row);
  }
}

function toAssessmentDecision(row: Record<string, unknown>): AssessmentDecision {
  const requiredReviewerId = row.required_reviewer_id;
  return {
    id: String(row.id),
    organizationId: String(row.organization_id) as OrganizationId,
    vacancyId: String(row.vacancy_id),
    applicationId: String(row.application_id),
    outcome: String(row.outcome),
    criteria: toTextList(row.criteria),
    evidence: toEvidenceList(row.evidence),
    ...(typeof requiredReviewerId === 'string' ? { requiredReviewerId } : {}),
    recordedAt: row.recorded_at instanceof Date ? row.recorded_at : new Date(String(row.recorded_at)),
  };
}

function toTextList(value: unknown): readonly string[] {
  const parsed: unknown = typeof value === 'string' ? JSON.parse(value) : value;
  if (!Array.isArray(parsed) || !parsed.every((item) => typeof item === 'string')) {
    throw new Error('Assessment outcome contains invalid vacancy criteria');
  }
  return parsed;
}

function toEvidenceList(value: unknown): AssessmentDecisionInput['evidence'] {
  const parsed: unknown = typeof value === 'string' ? JSON.parse(value) : value;
  if (!Array.isArray(parsed) || !parsed.every(isEvidence)) {
    throw new Error('Assessment outcome contains invalid criterion evidence');
  }
  return parsed;
}

function isEvidence(value: unknown): value is AssessmentDecisionInput['evidence'][number] {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return false;
  const record = value as Record<string, unknown>;
  return typeof record.criterion === 'string' && typeof record.evidence === 'string';
}
