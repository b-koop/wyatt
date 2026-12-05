import { sql } from 'drizzle-orm';
import type { DatabaseTransaction } from '@wyatt/db';
import type { ExecutionContext } from '@wyatt/kernel';
import type { AccessibleConcernRepository, SubmitAccessibleConcernInput } from '../application/accessible-concern-intake.ts';

export class PostgresAccessibleConcernRepository implements AccessibleConcernRepository {
  constructor(private readonly transaction: DatabaseTransaction) {}

  private eligibleContacts(context: ExecutionContext) {
    return sql`
      FROM workforce.employee_concern_contacts contact
      JOIN workforce.employee_profile_account_links link ON link.organization_id = contact.organization_id
      WHERE contact.organization_id = ${context.organizationId}::uuid
        AND link.employee_principal_id = ${context.principal.id} AND link.linked_at <= ${context.now}
        AND contact.principal_id <> link.employee_principal_id AND contact.designated_at <= ${context.now}
    `;
  }

  async findContact(context: ExecutionContext) {
    const result = await this.transaction.execute<{ contactPrincipalId: string; contactName: string }>(sql`
      SELECT contact.principal_id AS "contactPrincipalId", contact.contact_name AS "contactName"
      ${this.eligibleContacts(context)}
      ORDER BY contact.designated_at, contact.principal_id
      LIMIT 1
    `);
    return result.rows[0];
  }

  async submit(context: ExecutionContext, input: SubmitAccessibleConcernInput) {
    const result = await this.transaction.execute<{ id: string }>(sql`
      INSERT INTO workforce.accessible_concern_reports
        (organization_id, reporter_principal_id, contact_principal_id, message, received_at)
      SELECT contact.organization_id, link.employee_principal_id, contact.principal_id, ${input.message}, ${context.now}
      ${this.eligibleContacts(context)} AND contact.principal_id = ${input.contactPrincipalId}
      RETURNING id
    `);
    return result.rows[0]?.id;
  }

  async listForTriage(context: ExecutionContext) {
    const result = await this.transaction.execute<{ reportId: string; message: string; receivedAt: Date | string }>(sql`
      SELECT id AS "reportId", message, received_at AS "receivedAt"
      FROM workforce.accessible_concern_reports
      WHERE organization_id = ${context.organizationId}::uuid
        AND contact_principal_id = ${context.principal.id} AND received_at <= ${context.now}
      ORDER BY received_at, id
    `);
    return result.rows.map(row => ({ ...row, receivedAt: new Date(row.receivedAt) }));
  }
}
