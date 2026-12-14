import { randomUUID } from 'node:crypto';
import { sql } from 'drizzle-orm';
import type { DatabaseTransaction } from '@wyatt/db';
import type { ExecutionContext, OrganizationId } from '@wyatt/kernel';
import type { QualificationEvidence, RecordQualificationEvidenceInput } from '../contracts.js';
import type { QualificationEvidenceRepository } from '../application/qualification-evidence.js';

export class PostgresQualificationEvidenceRepository implements QualificationEvidenceRepository {
  constructor(private readonly transaction: DatabaseTransaction) {}

  async record(context: ExecutionContext, input: RecordQualificationEvidenceInput): Promise<QualificationEvidence> {
    const id = randomUUID();
    await this.transaction.execute(sql`
      INSERT INTO talent.qualification_evidence (
        organization_id, id, worker_principal_id, qualification, source_reference,
        valid_from, valid_until, recorded_by_principal_id, recorded_at
      ) VALUES (
        ${context.organizationId}::uuid, ${id}::uuid, ${input.workerPrincipalId}, ${input.qualification},
        ${input.sourceReference}, ${input.validFrom}::date, ${input.validUntil}::date,
        ${context.principal.id}, ${context.now}
      )
    `);
    return { ...input, id };
  }

  async find(organizationId: OrganizationId, id: string): Promise<QualificationEvidence | undefined> {
    const result = await this.transaction.execute<Readonly<QualificationEvidence>>(sql`
      SELECT id, worker_principal_id AS "workerPrincipalId", qualification,
        source_reference AS "sourceReference",
        to_char(valid_from, 'YYYY-MM-DD') AS "validFrom",
        to_char(valid_until, 'YYYY-MM-DD') AS "validUntil"
      FROM talent.qualification_evidence
      WHERE organization_id = ${organizationId}::uuid AND id = ${id}::uuid
    `);
    return result.rows[0];
  }
}
