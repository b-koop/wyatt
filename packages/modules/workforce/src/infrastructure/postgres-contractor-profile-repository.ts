import { sql } from 'drizzle-orm';
import type { ExecutionContext } from '@wyatt/kernel';
import type { ContractorSelfProfileRepository, LinkContractorProfileAccountInput, ContractorProfileCorrectionRequest, SubmitContractorProfileCorrectionRequestInput } from '../application/contractor-self-profile.ts';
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

interface ContractorCorrectionRow extends Record<string, unknown> {
  id: string;
  field: ContractorProfileCorrectionRequest['field'];
  proposedValue: string;
}

export class PostgresContractorProfileRepository implements ContractorProfileRepository, ContractorSelfProfileRepository {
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

  async linkAccount(context: ExecutionContext, input: LinkContractorProfileAccountInput): Promise<'linked' | 'not_found' | 'conflict'> {
    const result = await this.transaction.execute<{ profileExists: boolean; linked: boolean }>(sql`
      WITH profile AS (
        SELECT organization_id, id FROM workforce.contractor_profiles
        WHERE organization_id = ${context.organizationId}::uuid AND id = ${input.contractorProfileId}::uuid
      ), inserted AS (
        INSERT INTO workforce.contractor_profile_account_links
          (organization_id, contractor_profile_id, contractor_principal_id, linked_by_principal_id, linked_at)
        SELECT organization_id, id, ${input.contractorPrincipalId}, ${context.principal.id}, ${context.now}
        FROM profile
        ON CONFLICT DO NOTHING
        RETURNING contractor_profile_id
      )
      SELECT EXISTS (SELECT 1 FROM profile) AS "profileExists", EXISTS (SELECT 1 FROM inserted) AS linked
    `);
    const outcome = result.rows[0];
    if (outcome.linked) return 'linked';
    return outcome.profileExists ? 'conflict' : 'not_found';
  }

  async getOwnProfile(context: ExecutionContext, profileId?: string): Promise<{ workDetails: string; occupation: string } | undefined> {
    const result = await this.transaction.execute<{ workDetails: string; occupation: string }>(sql`
      SELECT profile.work_details AS "workDetails", profile.occupation
      FROM workforce.contractor_profile_account_links link
      JOIN workforce.contractor_profiles profile
        ON profile.organization_id = link.organization_id AND profile.id = link.contractor_profile_id
      WHERE link.organization_id = ${context.organizationId}::uuid
        AND link.contractor_principal_id = ${context.principal.id}
        AND link.linked_at <= ${context.now}
        ${profileId ? sql`AND link.contractor_profile_id = ${profileId}::uuid` : sql``}
    `);
    return result.rows[0];
  }

  async submitCorrection(
    context: ExecutionContext,
    input: SubmitContractorProfileCorrectionRequestInput,
  ): Promise<'not_found' | 'conflict' | ContractorProfileCorrectionRequest> {
    const result = await this.transaction.execute<{
      linked: boolean;
      id: string | null;
    }>(sql`
      WITH link AS (
        SELECT organization_id, contractor_profile_id FROM workforce.contractor_profile_account_links
        WHERE organization_id = ${context.organizationId}::uuid AND contractor_principal_id = ${context.principal.id}
          AND linked_at <= ${context.now}
      ), inserted AS (
        INSERT INTO workforce.contractor_profile_correction_requests
          (organization_id, contractor_profile_id, field, proposed_value, submitted_at)
        SELECT organization_id, contractor_profile_id, ${input.field}, ${input.proposedValue}, ${context.now}
        FROM link
        ON CONFLICT DO NOTHING
        RETURNING id
      )
      SELECT EXISTS (SELECT 1 FROM link) AS linked, (SELECT id FROM inserted) AS id
    `);
    const outcome = result.rows[0];
    if (!outcome.linked) return 'not_found';
    if (!outcome.id) return 'conflict';
    return { id: outcome.id, ...input, status: 'pending' };
  }

  async getOwnCorrection(context: ExecutionContext, requestId: string): Promise<ContractorProfileCorrectionRequest | undefined> {
    const result = await this.transaction.execute<ContractorCorrectionRow>(sql`
      SELECT request.id, request.field, request.proposed_value AS "proposedValue"
      FROM workforce.contractor_profile_correction_requests request
      JOIN workforce.contractor_profile_account_links link
        USING (organization_id, contractor_profile_id)
      WHERE request.organization_id = ${context.organizationId}::uuid AND request.id = ${requestId}::uuid
        AND link.contractor_principal_id = ${context.principal.id} AND link.linked_at <= ${context.now}
    `);
    const row = result.rows[0];
    return row && { ...row, status: 'pending' };
  }

  async listCorrections(context: ExecutionContext, profileId: string): Promise<readonly ContractorProfileCorrectionRequest[]> {
    const result = await this.transaction.execute<ContractorCorrectionRow>(sql`
      SELECT id, field, proposed_value AS "proposedValue"
      FROM workforce.contractor_profile_correction_requests
      WHERE organization_id = ${context.organizationId}::uuid AND contractor_profile_id = ${profileId}::uuid
      ORDER BY submitted_at, id
    `);
    return result.rows.map(row => ({ ...row, status: 'pending' }));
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
