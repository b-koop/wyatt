import { randomUUID } from 'node:crypto';
import { commerceMigrations } from '@wyatt/commerce/migrations';
import { createDatabase, type Database } from '@wyatt/db';
import { migrate, migrateModule } from '@wyatt/db/migrate';
import type { ExecutionContext } from '@wyatt/kernel';
import { organizationMigrations } from '@wyatt/organization/migrations';
import { createWyattApplication } from '@wyatt/service';

export class CommerceScenario {
  private database?: Database;
  private ownerDatabase?: Database;
  private organizationId?: ExecutionContext['organizationId'];

  async prepareAccounts() {
    const { DATABASE_OWNER_URL: ownerUrl, DATABASE_APP_URL: appUrl } = process.env;
    if (!ownerUrl || !appUrl) throw new Error('DATABASE_OWNER_URL and DATABASE_APP_URL are required for commerce scenarios');
    await migrate(ownerUrl);
    await migrateModule(ownerUrl, 'organization', organizationMigrations);
    await migrateModule(ownerUrl, 'commerce', commerceMigrations);

    this.database = createDatabase(appUrl);
    this.ownerDatabase = createDatabase(ownerUrl);
    const wyatt = createWyattApplication({ database: this.database, organizationBaseDomain: 'example.test' });
    const principal = (...permissions: string[]) => ({
      id: randomUUID() as ExecutionContext['principal']['id'],
      kind: 'user' as const,
      permissions,
    });
    const workspace = await wyatt.bootstrap.organization.createWorkspace(principal('organization.create'), {
      name: 'Commerce Workspace',
      primaryOperatingJurisdiction: 'United States',
    });
    if (!workspace.ok) throw new Error('Expected to create a commerce workspace');
    this.organizationId = workspace.value.id;
    const context = (...permissions: string[]): ExecutionContext => ({
      organizationId: workspace.value.id,
      now: new Date('2026-01-20T00:00:00Z'),
      principal: principal(...permissions),
    });
    return {
      commerce: wyatt.modules.commerce,
      publisher: context('commerce.offer.publish'),
      sales: context('commerce.order.confirm'),
      customer: context('commerce.order.read.own'),
      fulfillment: context('commerce.order.read.fulfillment'),
    };
  }

  async close() {
    try {
      if (this.organizationId) {
        await this.ownerDatabase?.pool.query('DELETE FROM organization.workspaces WHERE organization_id = $1', [this.organizationId]);
      }
    } finally {
      await Promise.all([this.ownerDatabase?.close(), this.database?.close()]);
    }
  }
}
