import { PREPARE_CONTRACTOR_ONBOARDING_PERMISSION, type ContractorOnboarding } from '@wyatt/onboarding';
import { randomUUID } from 'node:crypto';
import { ok } from '@wyatt/kernel';
import { createDatabase, withOrganization, type Database } from '@wyatt/db';
import { migrateModule } from '@wyatt/db/migrate';
import type { ExecutionContext, Result } from '@wyatt/kernel';
import { onboardingMigrations } from '@wyatt/onboarding/migrations';
import { organizationMigrations } from '@wyatt/organization/migrations';
import { createWyattApplication, type WyattApplication } from '@wyatt/service';
import { workforceMigrations } from '@wyatt/workforce/migrations';

export interface ConfiguredOnboardingTask {
  readonly name: string;
  readonly purpose: string;
  readonly responsibleOwner: string;
  readonly initialStatus: string;
}

export class ContractorStartScenario {
  readonly configuredTasks: ConfiguredOnboardingTask[] = [];
  private readonly serviceProfile: { name: string; country: string; contractorSignupApproved: boolean; enabledServiceRequiredInformation: readonly never[]; onboardingTasks: ConfiguredOnboardingTask[] } = {
    name: 'Pine & Alder Studio',
    country: 'US',
    contractorSignupApproved: true,
    enabledServiceRequiredInformation: [],
    onboardingTasks: this.configuredTasks,
  };
  private ownerDatabase?: Database;
  private database?: Database;
  private wyatt?: WyattApplication;
  private administratorContext?: ExecutionContext;
  private contractorContext?: ExecutionContext;
  private organizationCreated = false;
  private workState?: string;
  private startDate?: string;
  private preparation?: Result<unknown>;
  private result?: Result<ContractorOnboarding>;

  async setUpPreapprovedOrganization(): Promise<void> {
    const ownerUrl = process.env.DATABASE_OWNER_URL;
    const appUrl = process.env.DATABASE_APP_URL;
    if (!ownerUrl || !appUrl) {
      throw new Error('DATABASE_OWNER_URL and DATABASE_APP_URL are required for contractor onboarding service scenarios');
    }
    await migrateModule(ownerUrl, 'organization', organizationMigrations);
    await migrateModule(ownerUrl, 'workforce', workforceMigrations);
    await migrateModule(ownerUrl, 'onboarding', onboardingMigrations);
    this.ownerDatabase = createDatabase(ownerUrl);
    this.database = createDatabase(appUrl);
    const workspaceProfiles = {
      getForOrganization: async () => ok(this.serviceProfile),
    };
    this.wyatt = createWyattApplication({
      database: this.database,
      organizationBaseDomain: 'example.test',
      workspaceProfiles,
    });

    const administrator = {
      id: randomUUID() as ExecutionContext['principal']['id'],
      kind: 'user' as const,
      permissions: ['organization.create', 'onboarding.manage', PREPARE_CONTRACTOR_ONBOARDING_PERMISSION],
    };
    const created = await this.wyatt.bootstrap.organization.createWorkspace(administrator, {
      name: 'Pine & Alder Studio',
      primaryOperatingJurisdiction: 'United States',
    });
    if (!created.ok) throw new Error('Given step must create the U.S. organization first');
    this.organizationCreated = true;
    this.administratorContext = {
      organizationId: created.value.id,
      principal: administrator,
      now: new Date('2026-11-04T12:00:00.000Z'),
    };
  }

  async confirmBusinessIdentity(): Promise<void> {
    const context = this.administratorContext;
    if (!this.wyatt || !context) throw new Error('Given step must create the U.S. organization first');
    const result = await this.wyatt.modules.onboarding.recordContractingBusinessIdentity(context, {
      legalName: 'Pine & Alder Studio LLC',
      businessAddress: '17 Example Way, Denver, CO 80202',
    });
    if (!result.ok) throw new Error(`Given step must confirm the contracting business identity (${result.error.code})`);
  }

  grantContractorOnboardingAccess(): void {
    const organizationId = this.administratorContext?.organizationId;
    if (!organizationId) throw new Error('Given step must create the U.S. organization first');
    this.contractorContext = {
      organizationId,
      principal: {
        id: randomUUID() as ExecutionContext['principal']['id'],
        kind: 'user',
        permissions: ['onboarding.start'],
      },
      now: new Date('2026-11-04T12:00:00.000Z'),
    };
  }

  recordEngagement(workState: string, startDate: string): void {
    this.workState = workState;
    this.startDate = startDate;
  }

  configureTask(task: ConfiguredOnboardingTask): void {
    this.configuredTasks.push(task);
  }

  async prepareContractorOnboarding(): Promise<void> {
    if (!this.wyatt || !this.administratorContext) {
      throw new Error('Given step must create the U.S. organization first');
    }
    this.preparation = await this.wyatt.modules.onboarding.prepareContractorOnboarding(this.administratorContext, {});
  }

  async startOnboarding(): Promise<void> {
    if (!this.wyatt || !this.contractorContext || !this.workState || !this.startDate) {
      throw new Error('Given steps must establish contractor access and record engagement details first');
    }
    this.result = await this.wyatt.modules.onboarding.startContractorOnboarding(this.contractorContext, {
      workState: this.workState,
      startDate: this.startDate,
    });
  }


  startChangeAccounts() {
    const { wyatt, administratorContext: administrator, contractorContext: contractor, result } = this;
    if (!wyatt || !administrator || !contractor || !result?.ok) throw new Error('Expected started contractor onboarding');
    return { onboarding: wyatt.modules.onboarding, administrator, contractor, onboardingId: result.value.id };
  }

  get preparationResult(): Result<unknown> | undefined {
    return this.preparation;
  }
  get onboardingResult(): Result<unknown> | undefined {
    return this.result;
  }

  async close(): Promise<void> {
    const ownerDatabase = this.ownerDatabase;
    const database = this.database;
    const context = this.administratorContext;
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
