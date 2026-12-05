import { sql } from 'drizzle-orm';
import type { DatabaseTransaction } from '@wyatt/db';
import type { ExecutionContext } from '@wyatt/kernel';
import type { RecordSupplierEvidenceInput } from '../contracts.js';
import type { SupplierEvidenceRepository } from '../application/supplier-evidence.js';

export class PostgresSupplierEvidenceRepository implements SupplierEvidenceRepository {
  constructor(private readonly transaction: DatabaseTransaction) {}

  async record(context: ExecutionContext, input: RecordSupplierEvidenceInput): Promise<boolean> {
    const result = await this.transaction.execute(sql`
      INSERT INTO procurement.supplier_evidence
        (organization_id, supplier_id, evidence_reference, evidence_type, required, valid_through, recorded_by, recorded_at)
      SELECT organization_id, id, ${input.evidenceReference}, ${input.evidenceType}, ${input.required},
        ${input.validThrough}::date, ${context.principal.id}, ${context.now}
      FROM procurement.supplier_proposals
      WHERE organization_id = ${context.organizationId}::uuid AND id = ${input.supplierId}::uuid
      ON CONFLICT DO NOTHING
      RETURNING evidence_reference
    `);
    return result.rows.length > 0;
  }

  async list(context: ExecutionContext, supplierId: string): Promise<Omit<RecordSupplierEvidenceInput, 'supplierId'>[] | undefined> {
    const result = await this.transaction.execute<{ evidence: Omit<RecordSupplierEvidenceInput, 'supplierId'>[] }>(sql`
      SELECT COALESCE(jsonb_agg(jsonb_build_object(
        'evidenceReference', evidence.evidence_reference, 'evidenceType', evidence.evidence_type,
        'required', evidence.required, 'validThrough', to_char(evidence.valid_through, 'YYYY-MM-DD')
      ) ORDER BY evidence.evidence_reference) FILTER (WHERE evidence.evidence_reference IS NOT NULL), '[]'::jsonb) AS evidence
      FROM procurement.supplier_proposals supplier
      LEFT JOIN procurement.supplier_evidence evidence
        ON evidence.organization_id = supplier.organization_id AND evidence.supplier_id = supplier.id
      WHERE supplier.organization_id = ${context.organizationId}::uuid AND supplier.id = ${supplierId}::uuid
      GROUP BY supplier.organization_id, supplier.id
    `);
    return result.rows[0]?.evidence;
  }
}
