import { randomUUID } from 'node:crypto';
import { createDatabase, withOrganization, type Database } from '@wyatt/db';
import { migrateModule } from '@wyatt/db/migrate';
import type { ExecutionContext, Result } from '@wyatt/kernel';
import { onboardingMigrations } from '@wyatt/onboarding/migrations';
import { organizationMigrations } from '@wyatt/organization/migrations';
import { workforceMigrations } from '@wyatt/workforce/migrations';
import { createWyattApplication, type WyattApplication } from '@wyatt/service';

export class ContractingBusinessIdentityScenario {
  private ownerDatabase?: Database;
  private database?: Database;
  private wyatt?: WyattApplication;
  private context?: ExecutionContext;
  private organizationCreated = false;
  private identityResult?: Result<unknown>;

  async createOrganizationWithoutBusinessIdentity(): Promise<void> {
    const ownerUrl = process.env.DATABASE_OWNER_URL;
    const appUrl = process.env.DATABASE_APP_URL;
    if (!ownerUrl || !appUrl) {
      throw new Error('DATABASE_OWNER_URL and DATABASE_APP_URL are required for contracting business identity scenarios');
    }
    await migrateModule(ownerUrl, 'organization', organizationMigrations);
    await migrateModule(ownerUrl, 'workforce', workforceMigrations);
    await migrateModule(ownerUrl, 'onboarding', onboardingMigrations);
    this.ownerDatabase = createDatabase(ownerUrl);
    this.database = createDatabase(appUrl);
    this.wyatt = createWyattApplication({ database: this.database, organizationBaseDomain: 'example.test' });

    const creator = {
      id: randomUUID() as ExecutionContext['principal']['id'],
      kind: 'user' as const,
      permissions: ['organization.create'],
    };
    const created = await this.wyatt.bootstrap.organization.createWorkspace(creator, {
      name: 'People Operations',
      primaryOperatingJurisdiction: 'United States',
    });
    if (!created.ok) throw new Error('Given step must create the Wyatt organization first');

    this.organizationCreated = true;
    this.context = {
      organizationId: created.value.id,
      principal: { ...creator, permissions: [] },
      now: new Date('2026-01-01T00:00:00.000Z'),
    };
    await withOrganization(this.database, this.context, async (_transaction, client) => {
      const existing = await client.query(
        'SELECT organization_id FROM onboarding.contracting_business_identities WHERE organization_id=$1',
        [this.context!.organizationId],
      );
      if (existing.rowCount !== 0) throw new Error('Given step must start without a contracting business identity');
    });
  }

  async confirmInitialAdministrator(): Promise<void> {
    if (!this.wyatt || !this.context) throw new Error('Given step must create the Wyatt organization first');
    const workspace = await this.wyatt.modules.organization.getWorkspace(this.context, {});
    if (!workspace.ok || !workspace.value.isInitialAdministrator) {
      throw new Error('Given step must establish the organization creator as its initial administrator');
    }
  }

  async record(legalName: string, businessAddress: string): Promise<void> {
    if (!this.wyatt || !this.context) throw new Error('Given steps must establish the organization and its initial administrator first');
    this.identityResult = await this.wyatt.modules.onboarding.recordContractingBusinessIdentity(this.context, {
      legalName,
      businessAddress,
    });
  }

  get result(): Result<unknown> | undefined {
    return this.identityResult;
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
