import { randomUUID } from 'node:crypto';
import { createDatabase, withOrganization, type Database } from '@wyatt/db';
import { migrateModule } from '@wyatt/db/migrate';
import type { ExecutionContext, Result } from '@wyatt/kernel';
import { RECORD_EMPLOYEE_I9_REVIEW_PERMISSION, READ_EMPLOYEE_I9_REVIEW_PERMISSION } from '@wyatt/onboarding';
import { onboardingMigrations } from '@wyatt/onboarding/migrations';
import { organizationMigrations } from '@wyatt/organization/migrations';
import { createWyattApplication, type WyattApplication } from '@wyatt/service';
import { workforceMigrations } from '@wyatt/workforce/migrations';


export class FormI9ReviewScenario {
  private ownerDatabase?: Database;
  private database?: Database;
  private wyatt?: WyattApplication;
  private context?: ExecutionContext;
  private organizationCreated = false;
  private employeeProfileId?: string;
  private firstWorkDate?: string;
  private expectedLastWorkDate?: string;
  private recordResult?: Result<unknown>;
  private reviewResult?: Result<unknown>;

  async employeeBeganWork(firstWorkDate: string, formNumber: number): Promise<void> {
    if (formNumber !== 9) throw new Error('The selected scenario must concern Form I-9');
    await this.createOrganizationAndProfile();
    this.firstWorkDate = firstWorkDate;
  }

  employeeExpectedToWorkThrough(lastWorkDate: string): void {
    if (!this.employeeProfileId) throw new Error('Given step must create the employee profile first');
    this.expectedLastWorkDate = lastWorkDate;
  }

  async recordPendingSection2Review(): Promise<void> {
    if (!this.wyatt || !this.context || !this.employeeProfileId) {
      throw new Error('Given steps must create the employee profile before recording its Form I-9 review');
    }
    this.recordResult = await this.wyatt.modules.onboarding.recordFormI9Review(this.context, {
      employeeProfileId: this.employeeProfileId,
      formI9Applies: true,
      firstWorkDate: this.firstWorkDate ?? null,
      expectedLastWorkDate: this.expectedLastWorkDate ?? null,
      section2Status: 'pending',
      section2CompletedAt: null,
    });
  }

  async reviewEmployerVerificationStatus(): Promise<void> {
    if (!this.wyatt || !this.context || !this.employeeProfileId) {
      throw new Error('Given steps must establish an employee Form I-9 review first');
    }
    if (!this.recordResult) throw new Error('Given step must persist the employee Form I-9 review first');
    if (!this.recordResult.ok) {
      throw new Error(`Given step could not record the employee Form I-9 review: ${this.recordResult.error.code}`);
    }
    this.reviewResult = await this.wyatt.modules.onboarding.getFormI9Review(this.context, {
      employeeProfileId: this.employeeProfileId,
    });
  }

  get result(): Result<unknown> | undefined {
    return this.reviewResult;
  }

  get employeeId(): string | undefined {
    return this.employeeProfileId;
  }

  private async createOrganizationAndProfile(): Promise<void> {
    if (this.employeeProfileId) return;
    const ownerUrl = process.env.DATABASE_OWNER_URL;
    const appUrl = process.env.DATABASE_APP_URL;
    if (!ownerUrl || !appUrl) throw new Error('DATABASE_OWNER_URL and DATABASE_APP_URL are required for Form I-9 service scenarios');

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
    const workspace = await this.wyatt.bootstrap.organization.createWorkspace(creator, {
      name: 'People Operations',
      primaryOperatingJurisdiction: 'United States',
    });
    if (!workspace.ok) throw new Error(`Given step must create the Wyatt organization first: ${workspace.error.code}`);

    this.organizationCreated = true;
    this.context = {
      organizationId: workspace.value.id,
      principal: {
        ...creator,
        permissions: [
          RECORD_EMPLOYEE_I9_REVIEW_PERMISSION,
          READ_EMPLOYEE_I9_REVIEW_PERMISSION,
        ],
      },
      now: new Date('2026-02-02T12:00:00.000Z'),
    };
    const database = this.database;
    const context = this.context;
    if (!database || !context) throw new Error('Given step must establish the employee organization first');
    const employeeProfileId = randomUUID();
    await withOrganization(database, context, async (_transaction, client) => {
      await client.query(`INSERT INTO workforce.employee_profiles
        (organization_id, id, person_id, role, manager_id, work_location, engagement_category, occupation, job_title)
        VALUES ($1, $2, $3, $4, $5, NULL, $6, $7, $8)`,
      [context.organizationId, employeeProfileId, randomUUID(), 'People Operations Manager', randomUUID(), 'employee', 'Human Resources Specialist', 'Workforce Operations Lead']);
    });
    this.employeeProfileId = employeeProfileId;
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
