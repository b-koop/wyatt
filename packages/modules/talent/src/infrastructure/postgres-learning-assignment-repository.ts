import { randomUUID } from 'node:crypto';
import { sql } from 'drizzle-orm';
import type { DatabaseTransaction } from '@wyatt/db';
import type { OrganizationId, PrincipalId } from '@wyatt/kernel';
import type { AssignDevelopmentLearningInput, LearningAssignment } from '../contracts.js';
import type { LearningAssignmentRepository } from '../application/ports.js';

export class PostgresLearningAssignmentRepository implements LearningAssignmentRepository {
  constructor(private readonly transaction: DatabaseTransaction) {}

  async create(
    organizationId: OrganizationId,
    assignedByPrincipalId: PrincipalId,
    input: AssignDevelopmentLearningInput,
    assignedAt: Date,
  ): Promise<LearningAssignment> {
    const result = await this.transaction.execute(sql`
      INSERT INTO talent.learning_assignments (
        organization_id, id, worker_principal_id, learning_reference, purpose, due_date,
        assigned_by_principal_id, assigned_at
      ) VALUES (
        ${organizationId}::uuid, ${randomUUID()}::uuid, ${input.workerPrincipalId}, ${input.learningReference},
        ${input.purpose}, ${input.dueDate}::date, ${assignedByPrincipalId}, ${assignedAt}
      )
      RETURNING organization_id, id, worker_principal_id, learning_reference, purpose,
        to_char(due_date, 'YYYY-MM-DD') AS due_date, assigned_by_principal_id, assigned_at
    `);
    const row = result.rows[0];
    if (!row) throw new Error('Development learning assignment was not returned by PostgreSQL');
    return this.toAssignment(row);
  }

  async getOwn(
    organizationId: OrganizationId,
    workerPrincipalId: PrincipalId,
  ): Promise<readonly LearningAssignment[]> {
    const result = await this.transaction.execute(sql`
      SELECT organization_id, id, worker_principal_id, learning_reference, purpose,
        to_char(due_date, 'YYYY-MM-DD') AS due_date, assigned_by_principal_id, assigned_at
      FROM talent.learning_assignments
      WHERE organization_id = ${organizationId}::uuid
        AND worker_principal_id = ${workerPrincipalId}
      ORDER BY due_date ASC, assigned_at ASC, id ASC
    `);
    return result.rows.map((row) => this.toAssignment(row));
  }

  private toAssignment(row: Record<string, unknown>): LearningAssignment {
    return {
      id: String(row.id),
      organizationId: String(row.organization_id) as OrganizationId,
      workerPrincipalId: String(row.worker_principal_id) as PrincipalId,
      learningReference: String(row.learning_reference),
      purpose: String(row.purpose),
      dueDate: String(row.due_date),
      assignedByPrincipalId: String(row.assigned_by_principal_id) as PrincipalId,
      assignedAt: row.assigned_at instanceof Date ? row.assigned_at : new Date(String(row.assigned_at)),
    };
  }
}
