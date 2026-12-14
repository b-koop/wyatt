import { sql } from 'drizzle-orm';
import type { DatabaseTransaction } from '@wyatt/db';
import type { ExecutionContext } from '@wyatt/kernel';
import type {
  PrepareTurnoverDefinitionDisputeInput, TurnoverDefinitionDispute, TurnoverDefinitionDisputeRepository,
} from '../application/turnover-definition-dispute.ts';

export class PostgresTurnoverDefinitionDisputeRepository implements TurnoverDefinitionDisputeRepository {
  constructor(private readonly transaction: DatabaseTransaction) {}

  async record(context: ExecutionContext, input: PrepareTurnoverDefinitionDisputeInput) {
    const result = await this.transaction.execute(sql`
      INSERT INTO workforce.turnover_definition_disputes
        (organization_id, id, period_start, period_end, selected_definition, alternate_definition,
          owner_principal_id, prepared_by, prepared_at)
      VALUES (${context.organizationId}::uuid, ${input.reportId}::uuid, ${input.periodStart}::date, ${input.periodEnd}::date,
        ${input.selectedDefinition}, ${input.alternateDefinition}, ${input.ownerPrincipalId}, ${context.principal.id}, ${context.now})
      ON CONFLICT (organization_id, id) DO NOTHING RETURNING id
    `);
    if (result.rows.length > 0) return true;
    const existing = await this.transaction.execute(sql`
      SELECT 1 FROM workforce.turnover_definition_disputes
      WHERE organization_id = ${context.organizationId}::uuid AND id = ${input.reportId}::uuid
        AND period_start = ${input.periodStart}::date AND period_end = ${input.periodEnd}::date
        AND selected_definition = ${input.selectedDefinition} AND alternate_definition = ${input.alternateDefinition}
        AND owner_principal_id = ${input.ownerPrincipalId} AND prepared_by = ${context.principal.id} AND prepared_at <= ${context.now}
    `);
    return existing.rows.length > 0;
  }

  async listAssigned(context: ExecutionContext): Promise<readonly TurnoverDefinitionDispute[]> {
    const result = await this.transaction.execute<PrepareTurnoverDefinitionDisputeInput>(sql`
      SELECT id AS "reportId", period_start::text AS "periodStart", period_end::text AS "periodEnd",
        selected_definition AS "selectedDefinition", alternate_definition AS "alternateDefinition",
        owner_principal_id AS "ownerPrincipalId"
      FROM workforce.turnover_definition_disputes
      WHERE organization_id = ${context.organizationId}::uuid AND owner_principal_id = ${context.principal.id}
        AND prepared_at <= ${context.now}
      ORDER BY prepared_at, id
    `);
    return result.rows.map(row => ({ ...row, comparison: 'withheld_pending_owner_review' }));
  }
}
