import { randomUUID } from 'node:crypto';
import { createDatabase, withOrganization, type Database } from '@wyatt/db';
import { migrateModule } from '@wyatt/db/migrate';
import type { ExecutionContext, Result } from '@wyatt/kernel';
import { organizationMigrations } from '@wyatt/organization/migrations';
import { createWyattApplication, type WyattApplication } from '@wyatt/service';

export class OrganizationInvitationExpiryScenario {
  private ownerDatabase?: Database;
  private database?: Database;
  private wyatt?: WyattApplication;
  private context?: ExecutionContext;
  private organizationCreated = false;
  private configurationResult?: Result<unknown>;

  async createOrganization(): Promise<void> {
    const ownerUrl = process.env.DATABASE_OWNER_URL;
    const appUrl = process.env.DATABASE_APP_URL;
    if (!ownerUrl || !appUrl) {
      throw new Error('DATABASE_OWNER_URL and DATABASE_APP_URL are required for organization invitation policy scenarios');
    }
    await migrateModule(ownerUrl, 'organization', organizationMigrations);
    this.ownerDatabase = createDatabase(ownerUrl);
    this.database = createDatabase(appUrl);
    this.wyatt = createWyattApplication({ database: this.database, organizationBaseDomain: 'example.test' });

    const principal = {
      id: randomUUID() as ExecutionContext['principal']['id'],
      kind: 'user' as const,
      permissions: ['organization.create'],
    };
    const created = await this.wyatt.bootstrap.organization.createWorkspace(principal, {
      name: 'People Operations',
      primaryOperatingJurisdiction: 'United States',
    });
    if (!created.ok) throw new Error('Given step must create the Wyatt organization first');

    this.organizationCreated = true;
    this.context = {
      organizationId: created.value.id,
      principal,
      now: new Date('2026-01-01T00:00:00.000Z'),
    };
  }

  async confirmInitialAdministrator(): Promise<void> {
    if (!this.wyatt || !this.context) throw new Error('Given step must create the Wyatt organization first');
    const workspace = await this.wyatt.modules.organization.getWorkspace(this.context, {});
    if (!workspace.ok || !workspace.value.isInitialAdministrator) {
      throw new Error('Given step must establish the organization creator as its initial administrator');
    }
  }

  async configureExpiry(expiryDays: number): Promise<void> {
    if (!this.wyatt || !this.context) throw new Error('Given steps must create the organization before configuring invitation expiry');
    this.configurationResult = await this.wyatt.modules.organization.configureContractorInvitationExpiry(this.context, { expiryDays });
  }

  get result(): Result<unknown> | undefined {
    return this.configurationResult;
  }

  async close(): Promise<void> {
    const ownerDatabase = this.ownerDatabase;
    const database = this.database;
    const context = this.context;
    try {
      if (ownerDatabase && context && this.organizationCreated) {
        await withOrganization(ownerDatabase, context, async (_transaction, client) => {
          await client.query('DELETE FROM organization.workspaces WHERE organization_id=$1', [context.organizationId]);
        });
      }
    } finally {
      await Promise.all([ownerDatabase?.close(), database?.close()]);
    }
  }
}
