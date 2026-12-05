import { sql } from 'drizzle-orm';
import type { DatabaseTransaction } from '@wyatt/db';
import type { ExecutionContext } from '@wyatt/kernel';
import type { ConfigureOnboardingTriggerInput, OnboardingTriggerConditionRepository, OnboardingTriggerOversight, SuspendOnboardingTriggerInput } from '../application/onboarding-trigger-condition.ts';

const owner = sql`coalesce(oversight_owner, configured_by)`;
const oversightFields = sql`${owner} AS "ownerPrincipalId", oversight_status AS status`;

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
        AND oversight_status = 'active' AND ${owner} = ${context.principal.id}
        AND (oversight_changed_at IS NULL OR oversight_changed_at <= ${context.now})
    `);
    return result.rows[0]?.workerField;
  }

  async findOversight(context: ExecutionContext, id: string) {
    const result = await this.transaction.execute<OnboardingTriggerOversight>(sql`
      SELECT ${oversightFields} FROM onboarding.trigger_conditions
      WHERE organization_id = ${context.organizationId}::uuid AND id = ${id}::uuid AND configured_at <= ${context.now}
        AND (oversight_changed_at IS NULL OR oversight_changed_at <= ${context.now})
    `);
    return result.rows[0];
  }

  async suspend(context: ExecutionContext, input: SuspendOnboardingTriggerInput) {
    const result = await this.transaction.execute<OnboardingTriggerOversight>(sql`
      UPDATE onboarding.trigger_conditions
      SET oversight_status = 'suspended', oversight_changed_at = ${context.now}, oversight_changed_by = ${context.principal.id}
      WHERE organization_id = ${context.organizationId}::uuid AND id = ${input.conditionId}::uuid
        AND configured_at <= ${context.now} AND (oversight_changed_at IS NULL OR oversight_changed_at <= ${context.now})
        AND oversight_status = 'active' AND ${owner} = ${input.expectedOwnerPrincipalId}
      RETURNING ${oversightFields}
    `);
    return result.rows[0];
  }

  async restore(context: ExecutionContext, id: string) {
    const result = await this.transaction.execute<OnboardingTriggerOversight>(sql`
      UPDATE onboarding.trigger_conditions
      SET oversight_status = 'active', oversight_owner = ${context.principal.id},
        oversight_changed_at = ${context.now}, oversight_changed_by = ${context.principal.id}
      WHERE organization_id = ${context.organizationId}::uuid AND id = ${id}::uuid
        AND oversight_status = 'suspended' AND oversight_changed_at <= ${context.now}
      RETURNING ${oversightFields}
    `);
    return result.rows[0];
  }
}
