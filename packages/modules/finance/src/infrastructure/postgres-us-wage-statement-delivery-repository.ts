import { sql } from 'drizzle-orm';
import type { DatabaseTransaction } from '@wyatt/db';
import type { ExecutionContext } from '@wyatt/kernel';
import type {
  FurnishUsWageStatementInput, PrepareUsWageStatementDeliveryInput, SetUsWageStatementConsentInput,
  UsWageStatementDelivery, UsWageStatementDeliveryRepository,
} from '../application/us-wage-statement-delivery.ts';

export class PostgresUsWageStatementDeliveryRepository implements UsWageStatementDeliveryRepository {
  constructor(private readonly transaction: DatabaseTransaction) {}

  async prepare(context: ExecutionContext, input: PrepareUsWageStatementDeliveryInput) {
    const result = await this.transaction.execute(sql`
      INSERT INTO finance.us_wage_statement_delivery
        (organization_id, employee_principal_id, disclosure_reference, access_through, prepared_at)
      VALUES (${context.organizationId}::uuid, ${input.employeePrincipalId}, ${input.disclosureReference},
        ${input.accessThrough}::date, ${context.now})
      ON CONFLICT (organization_id, employee_principal_id) DO NOTHING RETURNING employee_principal_id
    `);
    return result.rows.length > 0;
  }

  async setConsent(context: ExecutionContext, input: SetUsWageStatementConsentInput) {
    const change = input.consent
      ? sql`consented_at = CASE WHEN withdrawn_at IS NULL THEN coalesce(consented_at, ${context.now}) ELSE ${context.now} END, withdrawn_at = NULL`
      : sql`withdrawn_at = coalesce(withdrawn_at, ${context.now})`;
    const requiresPriorConsent = input.consent ? sql`` : sql`AND consented_at IS NOT NULL`;
    const result = await this.transaction.execute(sql`
      UPDATE finance.us_wage_statement_delivery SET ${change}
      WHERE organization_id = ${context.organizationId}::uuid AND employee_principal_id = ${context.principal.id}
        AND disclosure_reference = ${input.disclosureReference} AND prepared_at <= ${context.now}
        AND (consented_at IS NULL OR consented_at <= ${context.now})
        AND (withdrawn_at IS NULL OR withdrawn_at <= ${context.now})
        AND (furnished_at IS NULL OR (${!input.consent} AND furnished_at <= ${context.now}))
        ${requiresPriorConsent}
      RETURNING employee_principal_id
    `);
    return result.rows.length > 0;
  }

  async furnish(context: ExecutionContext, input: FurnishUsWageStatementInput) {
    const result = await this.transaction.execute(sql`
      UPDATE finance.us_wage_statement_delivery
      SET document_reference = ${input.documentReference}::uuid, notice_reference = ${input.noticeReference},
        furnished_at = coalesce(furnished_at, ${context.now})
      WHERE organization_id = ${context.organizationId}::uuid AND employee_principal_id = ${input.employeePrincipalId}
        AND (
          (furnished_at IS NULL AND consented_at <= ${context.now} AND withdrawn_at IS NULL
            AND (${context.now}::timestamptz AT TIME ZONE 'UTC')::date <= access_through)
          OR (furnished_at <= ${context.now} AND document_reference = ${input.documentReference}::uuid AND notice_reference = ${input.noticeReference})
        )
      RETURNING employee_principal_id
    `);
    return result.rows.length > 0;
  }

  async readOwn(context: ExecutionContext): Promise<UsWageStatementDelivery | undefined> {
    const result = await this.transaction.execute<Omit<UsWageStatementDelivery, 'taxYear' | 'form' | 'furnishedAt'> & { furnishedAt: string | null }>(sql`
      SELECT disclosure_reference AS "disclosureReference", access_through::text AS "accessThrough",
        CASE WHEN withdrawn_at <= ${context.now} THEN 'withdrawn'
             WHEN consented_at <= ${context.now} THEN 'granted' ELSE 'not_given' END AS consent,
        CASE WHEN furnished_at <= ${context.now} AND (${context.now}::timestamptz AT TIME ZONE 'UTC')::date <= access_through
             THEN document_reference END AS "documentReference",
        CASE WHEN furnished_at <= ${context.now} THEN furnished_at END AS "furnishedAt"
      FROM finance.us_wage_statement_delivery
      WHERE organization_id = ${context.organizationId}::uuid AND employee_principal_id = ${context.principal.id}
        AND prepared_at <= ${context.now}
    `);
    const row = result.rows[0];
    return row && { ...row, taxYear: 2025, form: 'W-2', furnishedAt: row.furnishedAt ? new Date(row.furnishedAt) : null };
  }
}
