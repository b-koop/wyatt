import { sql } from 'drizzle-orm';
import type { DatabaseTransaction } from '@wyatt/db';
import type { ExecutionContext } from '@wyatt/kernel';
import type { RecordSupplierEvaluationInput, SupplierEvaluation } from '../contracts.js';
import type { SupplierEvaluationRepository } from '../application/supplier-evaluation.js';

export class PostgresSupplierEvaluationRepository implements SupplierEvaluationRepository {
  constructor(private readonly transaction: DatabaseTransaction) {}

  async record(context: ExecutionContext, input: RecordSupplierEvaluationInput): Promise<boolean> {
    const { evaluationReference, ...evaluation } = input;
    const result = await this.transaction.execute(sql`
      INSERT INTO procurement.supplier_evaluations
        (organization_id, evaluation_reference, evaluation, recorded_by, recorded_at)
      VALUES (${context.organizationId}::uuid, ${evaluationReference}, ${JSON.stringify(evaluation)}::jsonb,
        ${context.principal.id}, ${context.now})
      ON CONFLICT DO NOTHING
      RETURNING evaluation_reference
    `);
    return result.rows.length > 0;
  }

  async find(context: ExecutionContext, reference: string): Promise<SupplierEvaluation | undefined> {
    const result = await this.transaction.execute<{
      evaluation: Omit<RecordSupplierEvaluationInput, 'evaluationReference'>;
      recordedAt: string;
    }>(sql`
      SELECT evaluation, recorded_at AS "recordedAt"
      FROM procurement.supplier_evaluations
      WHERE organization_id = ${context.organizationId}::uuid AND evaluation_reference = ${reference}
    `);
    const row = result.rows[0];
    return row && { ...row.evaluation, evaluationReference: reference, recordedAt: new Date(row.recordedAt) };
  }
}
