import { sql } from 'drizzle-orm';
import type { DatabaseTransaction } from '@wyatt/db';
import type { ExecutionContext } from '@wyatt/kernel';
import type { CreateSharedAccountGroupInput, RemoveSharedAccountGroupMemberInput, SharedAccountGroupRepository } from '../application/shared-account-group.ts';
import { workerAccessIsActive } from './postgres-worker-access-separation-repository.ts';

export class PostgresSharedAccountGroupRepository implements SharedAccountGroupRepository {
  constructor(private readonly transaction: DatabaseTransaction) {}

  async create(context: ExecutionContext, input: CreateSharedAccountGroupInput, digest: string) {
    const result = await this.transaction.execute<{ groupId: string }>(sql`
      WITH created AS (
        INSERT INTO access.shared_account_groups
          (organization_id, account_reference, rotate_on_departure, authenticator_digest, authenticator_changed_at)
        VALUES (${context.organizationId}::uuid, ${input.accountReference}, ${input.rotateOnDeparture}, ${digest}, ${context.now})
        ON CONFLICT (organization_id, account_reference) DO NOTHING
        RETURNING organization_id, id
      )
      INSERT INTO access.shared_account_group_members (organization_id, group_id, principal_id, added_at)
      SELECT created.organization_id, created.id, member.value, ${context.now}
      FROM created CROSS JOIN jsonb_array_elements_text(${JSON.stringify(input.memberPrincipalIds)}::jsonb) member
      RETURNING group_id AS "groupId"
    `);
    return result.rows[0]?.groupId;
  }

  async removeMember(context: ExecutionContext, input: RemoveSharedAccountGroupMemberInput, nextDigest: string) {
    const group = await this.transaction.execute<{ rotateOnDeparture: boolean }>(sql`
      SELECT rotate_on_departure AS "rotateOnDeparture" FROM access.shared_account_groups
      WHERE organization_id = ${context.organizationId}::uuid AND id = ${input.groupId}::uuid
        AND authenticator_changed_at <= ${context.now}
      FOR UPDATE
    `);
    const account = group.rows[0];
    if (!account) return undefined;
    const removed = await this.transaction.execute(sql`
      UPDATE access.shared_account_group_members SET removed_at = ${context.now}, removed_by = ${context.principal.id}
      WHERE organization_id = ${context.organizationId}::uuid AND group_id = ${input.groupId}::uuid
        AND principal_id = ${input.memberPrincipalId} AND added_at <= ${context.now} AND removed_at IS NULL
      RETURNING principal_id
    `);
    if (!removed.rows.length) return undefined;
    if (account.rotateOnDeparture) {
      await this.transaction.execute(sql`
        UPDATE access.shared_account_groups SET authenticator_digest = ${nextDigest}, authenticator_changed_at = ${context.now}
        WHERE organization_id = ${context.organizationId}::uuid AND id = ${input.groupId}::uuid
      `);
    }
    return account.rotateOnDeparture;
  }

  async findOwnAuthenticatorDigest(context: ExecutionContext, groupId: string) {
    const result = await this.transaction.execute<{ digest: string }>(sql`
      SELECT account.authenticator_digest AS digest
      FROM access.shared_account_groups account
      JOIN access.shared_account_group_members member ON member.organization_id = account.organization_id AND member.group_id = account.id
      WHERE account.organization_id = ${context.organizationId}::uuid AND account.id = ${groupId}::uuid
        AND member.principal_id = ${context.principal.id} AND member.added_at <= ${context.now}
        AND member.removed_at IS NULL AND account.authenticator_changed_at <= ${context.now}
        AND ${workerAccessIsActive(context.organizationId, context.principal.id, context.now)}
    `);
    return result.rows[0]?.digest;
  }
}
