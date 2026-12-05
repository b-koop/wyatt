import { sql } from 'drizzle-orm';
import type { DatabaseTransaction } from '@wyatt/db';
import type { ExecutionContext } from '@wyatt/kernel';
import type { CriticalSuccessionRole, SuccessionCoverage, SuccessionEvidence } from '../contracts.ts';
import type { SuccessionCoverageRepository } from '../application/succession-coverage.ts';

export class PostgresSuccessionCoverageRepository implements SuccessionCoverageRepository {
  constructor(private readonly transaction: DatabaseTransaction) {}

  async recordRole(context: ExecutionContext, role: CriticalSuccessionRole) {
    const result = await this.transaction.execute(sql`
      INSERT INTO talent.critical_succession_roles (organization_id, id, title, recorded_at)
      VALUES (${context.organizationId}::uuid, ${role.roleId}::uuid, ${role.title}, ${context.now})
      ON CONFLICT (organization_id, id) DO NOTHING RETURNING id
    `);
    return result.rows.length > 0;
  }

  async recordEvidence(context: ExecutionContext, evidence: SuccessionEvidence) {
    const result = await this.transaction.execute(sql`
      INSERT INTO talent.succession_evidence
        (organization_id, role_id, kind, record_reference, recorded_by, recorded_at)
      SELECT role.organization_id, role.id, ${evidence.kind}, ${evidence.recordReference}, ${context.principal.id}, ${context.now}
      FROM talent.critical_succession_roles role
      WHERE role.organization_id = ${context.organizationId}::uuid AND role.id = ${evidence.roleId}::uuid
        AND role.recorded_at <= ${context.now}
      ON CONFLICT (organization_id, role_id, kind, record_reference) DO NOTHING
      RETURNING role_id
    `);
    return result.rows.length > 0;
  }

  async list(context: ExecutionContext): Promise<readonly SuccessionCoverage[]> {
    const result = await this.transaction.execute<SuccessionCoverage>(sql`
      SELECT role.id AS "roleId", role.title,
        coalesce(array_agg(evidence.record_reference ORDER BY evidence.recorded_at, evidence.record_reference)
          FILTER (WHERE evidence.kind = 'readiness_assessment'), ARRAY[]::text[]) AS "readinessAssessments",
        coalesce(array_agg(evidence.record_reference ORDER BY evidence.recorded_at, evidence.record_reference)
          FILTER (WHERE evidence.kind = 'confirmed_appointment'), ARRAY[]::text[]) AS "confirmedAppointments"
      FROM talent.critical_succession_roles role
      LEFT JOIN talent.succession_evidence evidence
        ON evidence.organization_id = role.organization_id AND evidence.role_id = role.id
        AND evidence.recorded_at <= ${context.now}
      WHERE role.organization_id = ${context.organizationId}::uuid AND role.recorded_at <= ${context.now}
      GROUP BY role.id, role.title
      ORDER BY role.title, role.id
    `);
    return result.rows;
  }
}
