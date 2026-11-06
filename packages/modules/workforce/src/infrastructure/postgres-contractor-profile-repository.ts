import { sql } from 'drizzle-orm';
import type { DatabaseTransaction } from '@wyatt/db';
import type { CreateContractorProfileInput, ContractorProfile, ContractorClassificationReview } from '../index.js';
import type { ContractorProfileRepository } from '../application/create-contractor-profile.js';

interface ContractorProfileRow extends Record<string, unknown> {
  readonly id: string;
  readonly organizationId: string;
  readonly personId: string;
  readonly workDetails: string;
  readonly occupation: string;
}

interface ContractorClassificationReviewRow extends Record<string, unknown> {
  readonly id: string;
  readonly profileId: string;
  readonly status: 'pending';
}

export class PostgresContractorProfileRepository implements ContractorProfileRepository {
  constructor(private readonly transaction: DatabaseTransaction) {}

  async create(organizationId: string, input: CreateContractorProfileInput): Promise<ContractorProfile> {
    const profileResult = await this.transaction.execute<ContractorProfileRow>(sql`
      INSERT INTO workforce.contractor_profiles (organization_id, person_id, work_details, occupation)
      VALUES (${organizationId}, ${input.personId}, ${input.workDetails}, ${input.occupation})
      RETURNING id, organization_id AS "organizationId", person_id AS "personId", work_details AS "workDetails", occupation
    `);
    const profile = profileResult.rows[0];
    if (!profile) throw new Error('Contractor profile insert returned no row');

    await this.transaction.execute(sql`
      INSERT INTO workforce.contractor_classification_reviews (organization_id, profile_id)
      VALUES (${organizationId}, ${profile.id})
    `);

    return {
      ...profile,
      engagementCategory: 'contractor',
      legalClassification: null,
      classificationReviewStatus: 'pending',
    };
  }

  async listPending(organizationId: string): Promise<readonly ContractorClassificationReview[]> {
    const result = await this.transaction.execute<ContractorClassificationReviewRow>(sql`
      SELECT id, profile_id AS "profileId", status
      FROM workforce.contractor_classification_reviews
      WHERE organization_id = ${organizationId} AND status = 'pending'
      ORDER BY id
    `);
    return result.rows;
  }
}
