import { sql } from 'drizzle-orm';
import type { DatabaseTransaction } from '@wyatt/db';
import type { ExecutionContext } from '@wyatt/kernel';
import type { EscalateSupplierRiskFindingInput, SupplierRiskFinding } from '../contracts.js';
import type { SupplierRiskFindingRepository } from '../application/supplier-risk-finding.js';

export class PostgresSupplierRiskFindingRepository implements SupplierRiskFindingRepository {
  constructor(private readonly transaction: DatabaseTransaction) {}

  async record(context: ExecutionContext, input: EscalateSupplierRiskFindingInput): Promise<boolean> {
    const result = await this.transaction.execute(sql`
      INSERT INTO procurement.supplier_risk_findings
        (organization_id, finding_reference, supplier_id, reviewer_principal_id, allegation, evidence_references,
          planned_assessment, recorded_by, recorded_at)
      SELECT organization_id, ${input.findingReference}, id, ${input.reviewerPrincipalId}, ${input.allegation},
        ${JSON.stringify(input.evidenceReferences)}::jsonb, ${input.plannedAssessment}, ${context.principal.id}, ${context.now}
      FROM procurement.supplier_proposals
      WHERE organization_id = ${context.organizationId}::uuid AND id = ${input.supplierId}::uuid
      ON CONFLICT DO NOTHING
      RETURNING finding_reference
    `);
    return result.rows.length > 0;
  }

  async findAssigned(context: ExecutionContext, reference: string): Promise<SupplierRiskFinding | undefined> {
    const result = await this.transaction.execute<
      Omit<SupplierRiskFinding, 'status' | 'recordedAt'> & { recordedAt: string }
    >(sql`
      SELECT finding_reference AS "findingReference", supplier_id AS "supplierId",
        reviewer_principal_id AS "reviewerPrincipalId", allegation, evidence_references AS "evidenceReferences",
        planned_assessment AS "plannedAssessment", recorded_at AS "recordedAt"
      FROM procurement.supplier_risk_findings
      WHERE organization_id = ${context.organizationId}::uuid AND finding_reference = ${reference}
        AND reviewer_principal_id = ${context.principal.id}
    `);
    const row = result.rows[0];
    return row && { ...row, status: 'pending_due_diligence', recordedAt: new Date(row.recordedAt) };
  }
}
