import { sql } from 'drizzle-orm';
import type { DatabaseTransaction } from '@wyatt/db';
import type { ExecutionContext } from '@wyatt/kernel';
import type {
  AssignProjectAssetInput, ProjectAsset, ProjectAssetAlternativeInput, ProjectAssetsRepository,
  RecordProjectAssetMaintenanceInput, RegisterProjectAssetInput,
} from '../application/project-assets.ts';

export class PostgresProjectAssetsRepository implements ProjectAssetsRepository {
  constructor(private readonly transaction: DatabaseTransaction) {}

  async lock(context: ExecutionContext, assetId: string) {
    await this.transaction.execute(sql`
      SELECT pg_advisory_xact_lock(hashtextextended(${`projects.asset:${context.organizationId}:${assetId}`}, 0))
    `);
  }

  async maintenance(context: ExecutionContext, assetId: string, { from, through }: { from: string; through: string }) {
    const result = await this.transaction.execute<{ from: string; through: string; reason: string }>(sql`
      SELECT to_char(starts_on, 'YYYY-MM-DD') AS "from", to_char(ends_on, 'YYYY-MM-DD') AS "through", reason
      FROM projects.asset_maintenance
      WHERE organization_id = ${context.organizationId} AND asset_id = ${assetId} AND recorded_at <= ${context.now}
        AND starts_on <= ${through} AND ends_on >= ${from}
      ORDER BY starts_on, ends_on LIMIT 1
    `);
    return result.rows[0];
  }

  async recordMaintenance(context: ExecutionContext, { assetId, from, through, reason }: RecordProjectAssetMaintenanceInput) {
    const inserted = await this.transaction.execute(sql`
      INSERT INTO projects.asset_maintenance (organization_id, asset_id, starts_on, ends_on, reason, recorded_at)
      VALUES (${context.organizationId}, ${assetId}, ${from}, ${through}, ${reason}, ${context.now})
      ON CONFLICT (organization_id, asset_id, starts_on, ends_on) DO NOTHING RETURNING asset_id
    `);
    if (inserted.rows.length) return true;
    const existing = await this.transaction.execute(sql`
      SELECT 1 FROM projects.asset_maintenance
      WHERE organization_id = ${context.organizationId} AND asset_id = ${assetId}
        AND starts_on = ${from} AND ends_on = ${through} AND reason = ${reason} AND recorded_at <= ${context.now}
    `);
    return existing.rows.length > 0;
  }

  async storeAlternative(context: ExecutionContext, input: ProjectAssetAlternativeInput): ReturnType<ProjectAssetsRepository['storeAlternative']> {
    const { alternativeId, assetId, planId, ...details } = input;
    const encoded = JSON.stringify(details);
    const inserted = await this.transaction.execute(sql`
      INSERT INTO projects.asset_alternatives (organization_id, id, asset_id, plan_id, details, requested_at)
      VALUES (${context.organizationId}, ${alternativeId}, ${assetId}, ${planId}, ${encoded}::jsonb, ${context.now})
      ON CONFLICT (organization_id, id) DO NOTHING RETURNING id
    `);
    if (inserted.rows.length) return 'created';
    const existing = await this.transaction.execute(sql`
      SELECT 1 FROM projects.asset_alternatives
      WHERE organization_id = ${context.organizationId} AND id = ${alternativeId}
        AND asset_id = ${assetId} AND plan_id = ${planId} AND details = ${encoded}::jsonb AND requested_at <= ${context.now}
    `);
    return existing.rows.length ? 'retry' : 'conflict';
  }

  async readAlternative(context: ExecutionContext, alternativeId: string) {
    const result = await this.transaction.execute<{
      assetId: string; planId: string; details: ProjectAssetAlternativeInput; requestedAt: Date | string;
    }>(sql`
      SELECT asset_id AS "assetId", plan_id AS "planId", details, requested_at AS "requestedAt"
      FROM projects.asset_alternatives
      WHERE organization_id = ${context.organizationId} AND id = ${alternativeId} AND requested_at <= ${context.now}
    `);
    const row = result.rows[0];
    if (row) return { ...row.details, alternativeId, assetId: row.assetId, planId: row.planId, requestedAt: new Date(row.requestedAt) };
  }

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
}
