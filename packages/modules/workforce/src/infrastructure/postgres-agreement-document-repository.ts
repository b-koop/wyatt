import { sql } from 'drizzle-orm';
import type { DatabaseTransaction } from '@wyatt/db';
import type { ExecutionContext } from '@wyatt/kernel';
import type { AgreementDocument, AgreementDocumentRepository, RecordAgreementDocumentInput } from '../application/agreement-document.ts';

export class PostgresAgreementDocumentRepository implements AgreementDocumentRepository {
  constructor(private readonly transaction: DatabaseTransaction) {}

  async record(context: ExecutionContext, input: RecordAgreementDocumentInput) {
    const result = await this.transaction.execute<{ id: string }>(sql`
      INSERT INTO workforce.agreement_documents
        (organization_id, agreement_term_id, content, recorded_at, recorded_by)
      SELECT organization_id, id, ${input.content}, ${context.now}, ${context.principal.id}
      FROM workforce.agreement_terms
      WHERE organization_id = ${context.organizationId}::uuid AND id = ${input.agreementTermId}::uuid
        AND recorded_at <= ${context.now}
      RETURNING id
    `);
    return result.rows[0]?.id;
  }

  async find(context: ExecutionContext, documentId: string) {
    const result = await this.transaction.execute<AgreementDocument>(sql`
      SELECT id AS "documentId", agreement_term_id AS "agreementTermId", content
      FROM workforce.agreement_documents
      WHERE organization_id = ${context.organizationId}::uuid AND id = ${documentId}::uuid
        AND recorded_at <= ${context.now}
    `);
    return result.rows[0];
  }
}
