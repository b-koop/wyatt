import { randomUUID } from 'node:crypto';
import { createDatabase, type Database } from '@wyatt/db';
import { createWyatt, type Wyatt } from '@wyatt/service';
import { err, ok, type ExecutionContext, type Result } from '@wyatt/kernel';
import { createOnboardingModule, PREPARE_CONTRACTOR_ONBOARDING_PERMISSION, type ContractorOnboardingPreparation, type WorkspaceProfile, type WorkspaceProfileReader } from '@wyatt/onboarding';

export class ContractorOnboardingScenario {
  readonly workspaceName = 'Pine & Alder Studio';
  private database?: Database;
  private wyatt?: Wyatt;
  private context?: ExecutionContext;
  private profile?: WorkspaceProfile;
  private preparation?: Result<ContractorOnboardingPreparation>;

  async createWorkspace(): Promise<void> {
    const appUrl = process.env.DATABASE_APP_URL;
    if (!appUrl) throw new Error('DATABASE_APP_URL is required for contractor onboarding service scenarios');
    this.database = createDatabase(appUrl);
    this.context = {
      organizationId: randomUUID() as ExecutionContext['organizationId'],
      principal: {
        id: randomUUID() as ExecutionContext['principal']['id'],
        kind: 'user',
        permissions: [PREPARE_CONTRACTOR_ONBOARDING_PERMISSION],
      },
      now: new Date(),
    };
    this.profile = {
      name: this.workspaceName,
      country: 'US',
      contractorSignupApproved: false,
      enabledServiceRequiredInformation: [],
      onboardingTasks: [],
    };
    const workspaceProfiles: WorkspaceProfileReader = {
      getForOrganization: async (context) => {
        if (!this.context || !this.profile || context.organizationId !== this.context.organizationId) return err({ code: 'not_found' });
        return ok(this.profile);
      },
    };
    this.wyatt = createWyatt({
      database: this.database,
      modules: {
        onboarding: createOnboardingModule({
          workspaceProfiles,
          workspaceAdministrator: { isInitialAdministrator: async () => false },
        }),
      },
    });
  }

  approveContractorSignup(): void {
    if (!this.profile) throw new Error('Given step must create the workspace first');
    this.profile = { ...this.profile, contractorSignupApproved: true };
  }

  async prepare(): Promise<void> {
    if (!this.wyatt || !this.context) throw new Error('Given steps must create and approve the workspace first');
    this.preparation = await this.wyatt.modules.onboarding.prepareContractorOnboarding(this.context, {});
  }

  get result(): Result<ContractorOnboardingPreparation> | undefined {
    return this.preparation;
  }

  async close(): Promise<void> {
    await this.database?.close();
  }
}
