import { sql } from 'drizzle-orm';
import type { DatabaseTransaction } from '@wyatt/db';
import type { ExecutionContext } from '@wyatt/kernel';
import type { ApproveOfferingRevisionInput, OfferingDescriptionsRepository } from '../application/offering-descriptions.ts';

export class PostgresOfferingDescriptionsRepository implements OfferingDescriptionsRepository {
  constructor(private readonly transaction: DatabaseTransaction) {}

  async approve(context: ExecutionContext, input: ApproveOfferingRevisionInput): ReturnType<OfferingDescriptionsRepository['approve']> {
    const selected = sql`organization_id = ${context.organizationId} AND id = ${input.offerId} AND published_at <= ${context.now}`;
    const inserted = await this.transaction.execute(sql`
      INSERT INTO commerce.offering_description_approvals
        (organization_id, id, offer_id, description, effective_date, approved_at, approved_by)
      SELECT organization_id, ${input.revisionReference}, id, ${input.description}, ${input.effectiveDate}::date,
        ${context.now}, ${context.principal.id}
      FROM commerce.order_offers
      WHERE ${selected} AND ${input.effectiveDate}::date >= (published_at AT TIME ZONE 'UTC')::date
      ON CONFLICT (organization_id, id) DO NOTHING
      RETURNING id
    `);
    if (inserted.rows.length) return 'approved';
    const existing = await this.transaction.execute<{ matches: boolean }>(sql`
      SELECT (offer_id = ${input.offerId} AND description = ${input.description} AND effective_date = ${input.effectiveDate}::date
        AND approved_at <= ${context.now}) AS matches
      FROM commerce.offering_description_approvals
      WHERE organization_id = ${context.organizationId} AND id = ${input.revisionReference}
    `);
    const approval = existing.rows[0];
    if (approval) return approval.matches ? 'approved' : 'conflict';

    const offer = await this.transaction.execute(sql`SELECT 1 FROM commerce.order_offers WHERE ${selected}`);
    return offer.rows.length ? 'invalid_input' : 'not_found';
  }

  async publish(context: ExecutionContext, revisionReference: string) {
    const inserted = await this.transaction.execute(sql`
      INSERT INTO commerce.published_offering_descriptions (organization_id, revision_id, published_at, published_by)
      SELECT approval.organization_id, approval.id, ${context.now}, ${context.principal.id}
      FROM commerce.offering_description_approvals approval
      JOIN commerce.order_offers offer ON (offer.organization_id, offer.id) = (approval.organization_id, approval.offer_id)
      WHERE approval.organization_id = ${context.organizationId} AND approval.id = ${revisionReference}
        AND approved_at <= ${context.now} AND offer.published_by = ${context.principal.id}
      ON CONFLICT (organization_id, revision_id) DO NOTHING
      RETURNING revision_id
    `);
    if (inserted.rows.length) return true;
    const existing = await this.transaction.execute(sql`
      SELECT 1 FROM commerce.published_offering_descriptions
      WHERE organization_id = ${context.organizationId} AND revision_id = ${revisionReference}
        AND published_by = ${context.principal.id} AND published_at <= ${context.now}
    `);
    return existing.rows.length > 0;
  }

  async read(context: ExecutionContext, offerId: string): ReturnType<OfferingDescriptionsRepository['read']> {
    const result = await this.transaction.execute<{
      product: string; revisionReference: string | null; description: string; effectiveDate: string;
    }>(sql`
      SELECT offer.product, version.id AS "revisionReference", version.description, to_char(version.effective_date, 'YYYY-MM-DD') AS "effectiveDate"
      FROM commerce.order_offers offer
      CROSS JOIN LATERAL (
        SELECT NULL::uuid AS id, coalesce(offer.description, offer.product) AS description,
          (offer.published_at AT TIME ZONE 'UTC')::date AS effective_date, 0::bigint AS publication_order
        UNION ALL
        SELECT approval.id, approval.description, approval.effective_date, published.publication_order
        FROM commerce.offering_description_approvals approval
        JOIN commerce.published_offering_descriptions published
          ON (published.organization_id, published.revision_id) = (approval.organization_id, approval.id)
        WHERE (approval.organization_id, approval.offer_id) = (offer.organization_id, offer.id)
          AND published.published_at <= ${context.now}
      ) version
      WHERE offer.organization_id = ${context.organizationId} AND offer.id = ${offerId} AND offer.published_at <= ${context.now}
      ORDER BY version.effective_date DESC, version.publication_order DESC
    `);
    const first = result.rows[0];
    if (first) return {
      product: first.product,
      versions: result.rows.map(({ revisionReference, description, effectiveDate }) => ({ revisionReference, description, effectiveDate })),
    };
  }
}
