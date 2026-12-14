import { randomUUID } from 'node:crypto';
import { sql } from 'drizzle-orm';
import type { DatabaseTransaction } from '@wyatt/db';
import type { ExecutionContext } from '@wyatt/kernel';
import type {
  AssignProjectAssetInput, ProjectAsset, ProjectAssetHandoff, ProjectAssetsRepository,
  RecordProjectAssetHandoffInput, RegisterProjectAssetInput,
} from '../application/project-assets.ts';

export class PostgresProjectAssetsRepository implements ProjectAssetsRepository {
  constructor(private readonly transaction: DatabaseTransaction) {}

  async register(context: ExecutionContext, { assetId, name, supportedUses }: RegisterProjectAssetInput) {
    const uses = JSON.stringify(supportedUses);
    const inserted = await this.transaction.execute(sql`
      INSERT INTO projects.assets (organization_id, id, name, supported_uses, recorded_at)
      VALUES (${context.organizationId}, ${assetId}, ${name}, ${uses}::jsonb, ${context.now})
      ON CONFLICT (organization_id, id) DO NOTHING RETURNING id
    `);
    if (inserted.rows.length) return true;
    const existing = await this.transaction.execute(sql`
      SELECT 1 FROM projects.assets
      WHERE organization_id = ${context.organizationId} AND id = ${assetId} AND name = ${name}
        AND supported_uses = ${uses}::jsonb AND recorded_at <= ${context.now}
    `);
    return existing.rows.length > 0;
  }

  async read(context: ExecutionContext, assetId: string): Promise<ProjectAsset | undefined> {
    const result = await this.transaction.execute<{
      name: string;
      supportedUses: string[];
    } & (
      | { planId: null; taskIndex: null; custodianPrincipalId: null; intendedUse: null; reviewDate: null; assignedAt: null }
      | { planId: string; taskIndex: string; custodianPrincipalId: string; intendedUse: string; reviewDate: string; assignedAt: Date | string }
    )>(sql`
      SELECT a.name, a.supported_uses AS "supportedUses", x.plan_id AS "planId", x.task_index AS "taskIndex",
        x.custodian_principal_id AS "custodianPrincipalId", x.intended_use AS "intendedUse",
        to_char(x.review_date, 'YYYY-MM-DD') AS "reviewDate", x.assigned_at AS "assignedAt"
      FROM projects.assets a
      LEFT JOIN projects.asset_assignments x
        ON x.organization_id = a.organization_id AND x.asset_id = a.id AND x.assigned_at <= ${context.now}
      WHERE a.organization_id = ${context.organizationId} AND a.id = ${assetId} AND a.recorded_at <= ${context.now}
    `);
    const row = result.rows[0];
    if (!row) return undefined;
    const asset = { assetId, name: row.name, supportedUses: row.supportedUses };
    if (row.planId === null) return { ...asset, status: 'available', assignment: null };
    return {
      ...asset, status: 'assigned', assignment: {
        planId: row.planId, taskIndex: Number(row.taskIndex), custodianPrincipalId: row.custodianPrincipalId,
        intendedUse: row.intendedUse, reviewDate: row.reviewDate, assignedAt: new Date(row.assignedAt),
      },
    };
  }

  async assign(context: ExecutionContext, input: AssignProjectAssetInput) {
    const { assetId, planId, taskIndex, custodianPrincipalId, intendedUse, reviewDate } = input;
    const inserted = await this.transaction.execute(sql`
      INSERT INTO projects.asset_assignments (
        organization_id, asset_id, plan_id, task_index, custodian_principal_id, intended_use, review_date, assigned_at
      ) VALUES (${context.organizationId}, ${assetId}, ${planId}, ${taskIndex}, ${custodianPrincipalId}, ${intendedUse}, ${reviewDate}, ${context.now})
      ON CONFLICT (organization_id, asset_id) DO NOTHING RETURNING asset_id
    `);
    if (inserted.rows.length) return true;
    const existing = await this.transaction.execute(sql`
      SELECT 1 FROM projects.asset_assignments
      WHERE organization_id = ${context.organizationId} AND asset_id = ${assetId}
        AND plan_id = ${planId} AND task_index = ${taskIndex} AND custodian_principal_id = ${custodianPrincipalId}
        AND intended_use = ${intendedUse} AND review_date = ${reviewDate} AND assigned_at <= ${context.now}
    `);
    return existing.rows.length > 0;
  }
  async recordHandoff(
    context: ExecutionContext, { assetId, fromCustodianPrincipalId, toCustodianPrincipalId }: RecordProjectAssetHandoffInput,
  ) {
    const result = await this.transaction.execute(sql`
      WITH changed AS (
        UPDATE projects.asset_assignments
        SET custodian_principal_id = ${toCustodianPrincipalId}
        WHERE organization_id = ${context.organizationId} AND asset_id = ${assetId}
          AND custodian_principal_id = ${fromCustodianPrincipalId} AND assigned_at <= ${context.now}
        RETURNING asset_id
      )
      INSERT INTO projects.asset_handoffs (
        organization_id, id, asset_id, from_custodian_principal_id, to_custodian_principal_id,
        recorded_by_principal_id, handed_off_at
      )
      SELECT ${context.organizationId}, ${randomUUID()}, asset_id, ${fromCustodianPrincipalId},
        ${toCustodianPrincipalId}, ${context.principal.id}, ${context.now}
      FROM changed
      RETURNING id
    `);
    return result.rows.length > 0;
  }

  async readHandoffHistory(context: ExecutionContext, assetId: string): Promise<ProjectAssetHandoff[]> {
    const result = await this.transaction.execute<Omit<ProjectAssetHandoff, 'handedOffAt'> & { handedOffAt: Date | string }>(sql`
      SELECT id, asset_id AS "assetId", from_custodian_principal_id AS "fromCustodianPrincipalId",
        to_custodian_principal_id AS "toCustodianPrincipalId",
        recorded_by_principal_id AS "recordedByPrincipalId", handed_off_at AS "handedOffAt"
      FROM projects.asset_handoffs
      WHERE organization_id = ${context.organizationId} AND asset_id = ${assetId}
        AND handed_off_at <= ${context.now}
      ORDER BY handed_off_at, id
    `);
    return result.rows.map((handoff) => ({
      ...handoff,
      handedOffAt: handoff.handedOffAt instanceof Date ? handoff.handedOffAt : new Date(handoff.handedOffAt),
    }));
  }
}
