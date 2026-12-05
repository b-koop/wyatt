import { sql } from 'drizzle-orm';
import type { DatabaseTransaction } from '@wyatt/db';
import type { ExecutionContext } from '@wyatt/kernel';
import type { ConfigureOnboardingTriggerInput, OnboardingTriggerConditionRepository } from '../application/onboarding-trigger-condition.ts';

export class PostgresOnboardingTriggerConditionRepository implements OnboardingTriggerConditionRepository {
  constructor(private readonly transaction: DatabaseTransaction) {}

  async create(context: ExecutionContext, input: ConfigureOnboardingTriggerInput) {
    const result = await this.transaction.execute<{ id: string }>(sql`
      INSERT INTO onboarding.trigger_conditions (organization_id, worker_field, configured_at, configured_by)
      VALUES (${context.organizationId}::uuid, ${input.workerField}, ${context.now}, ${context.principal.id})
      RETURNING id
    `);
    return result.rows[0]!.id;
  }

  async findField(context: ExecutionContext, id: string) {
    const result = await this.transaction.execute<ConfigureOnboardingTriggerInput>(sql`
      SELECT worker_field AS "workerField" FROM onboarding.trigger_conditions
      WHERE organization_id = ${context.organizationId}::uuid AND id = ${id}::uuid AND configured_at <= ${context.now}
    `);
    return result.rows[0]?.workerField;
  }
}
