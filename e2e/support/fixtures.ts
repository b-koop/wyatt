import { ProjectsScenario } from './projects-scenario';
import { CommerceScenario } from './commerce-scenario';
import { test as base, createBdd } from "playwright-bdd";
import { AppShell } from "./app-shell";
import { WorkforceScenario } from "./workforce-scenario";
import { ContractorOnboardingScenario } from "./contractor-onboarding-scenario";
import { AuthScenario } from "./auth-scenario";
import { OrganizationInvitationExpiryScenario } from "./organization-invitation-expiry-scenario";
import { ContractingBusinessIdentityScenario } from "./contracting-business-identity-scenario";
import { ContractorInvitationScenario } from "./contractor-invitation-scenario";
import { FormI9ReviewScenario } from "./form-i9-review-scenario";
import { RecruitingScenario } from "./recruiting-scenario";
import { ProcurementScenario } from "./procurement-scenario";
import { FinanceScenario } from "./finance-scenario";
import { TimekeepingScenario } from "./timekeeping-scenario";
import { TalentScenario } from "./talent-scenario";
import { ContractorStartScenario } from './contractor-start-scenario';
import { DashboardAcceptanceScenario } from './dashboard-acceptance';
import { ContractorDashboardAcceptanceScenario } from './contractor-dashboard-acceptance';
type Fixtures = {
  projectsScenario: ProjectsScenario;
  commerceScenario: CommerceScenario;
  financeScenario: FinanceScenario;
  timekeepingScenario: TimekeepingScenario;
  talentScenario: TalentScenario;
  procurementScenario: ProcurementScenario;
  appShell: AppShell;
  workforceScenario: WorkforceScenario;
  contractorOnboardingScenario: ContractorOnboardingScenario;
  authScenario: AuthScenario;
  organizationInvitationExpiryScenario: OrganizationInvitationExpiryScenario;
  contractingBusinessIdentityScenario: ContractingBusinessIdentityScenario;
  contractorInvitationScenario: ContractorInvitationScenario;
  formI9ReviewScenario: FormI9ReviewScenario;
  recruitingScenario: RecruitingScenario;
  contractorStartScenario: ContractorStartScenario;
  dashboardAcceptanceScenario: DashboardAcceptanceScenario;
  contractorDashboardAcceptanceScenario: ContractorDashboardAcceptanceScenario;
  scenarioTitle: string;
};

export const test = base.extend<Fixtures>({
  projectsScenario: async ({}, use) => {
    const scenario = new ProjectsScenario();
    try {
      await use(scenario);
    } finally {
      await scenario.close();
    }
  },
  commerceScenario: async ({}, use) => {
    const scenario = new CommerceScenario();
    try {
      await use(scenario);
    } finally {
      await scenario.close();
    }
  },
  scenarioTitle: async ({}, use, testInfo) => {
    await use(testInfo.title);
  },
  appShell: async ({ page }, use) => {
    await use(new AppShell(page));
  },
  workforceScenario: async ({}, use) => {
    const scenario = new WorkforceScenario();
    try {
      await use(scenario);
    } finally {
      await scenario.close();
    }
  },
  contractorOnboardingScenario: async ({}, use) => {
    const scenario = new ContractorOnboardingScenario();
    try {
      await use(scenario);
    } finally {
      await scenario.close();
    }
  },
  contractorInvitationScenario: async ({}, use) => {
    const scenario = new ContractorInvitationScenario();
    try {
      await use(scenario);
    } finally {
      await scenario.close();
    }
  },
  formI9ReviewScenario: async ({}, use) => {
    const scenario = new FormI9ReviewScenario();
    try {
      await use(scenario);
    } finally {
      await scenario.close();
    }
  },
  recruitingScenario: async ({}, use) => {
    const scenario = new RecruitingScenario();
    try {
      await use(scenario);
    } finally {
      await scenario.close();
    }
  },
  procurementScenario: async ({}, use) => {
    const scenario = new ProcurementScenario();
    try {
      await use(scenario);
    } finally {
      await scenario.close();
    }
  },
  financeScenario: async ({}, use) => {
    const scenario = new FinanceScenario();
    try {
      await use(scenario);
    } finally {
      await scenario.close();
    }
  },
  talentScenario: async ({}, use) => {
    const scenario = new TalentScenario();
    try {
      await use(scenario);
    } finally {
      await scenario.close();
    }
  },
  timekeepingScenario: async ({}, use) => {
    const scenario = new TimekeepingScenario();
    try {
      await use(scenario);
    } finally {
      await scenario.close();
    }
  },

  contractorStartScenario: async ({}, use) => {
    const scenario = new ContractorStartScenario();
    try {
      await use(scenario);
    } finally {
      await scenario.close();
    }
  },
  dashboardAcceptanceScenario: async ({}, use) => {
    const scenario = new DashboardAcceptanceScenario();
    try {
      await use(scenario);
    } finally {
      await scenario.close();
    }
  },
  contractorDashboardAcceptanceScenario: async ({}, use) => {
    const scenario = new ContractorDashboardAcceptanceScenario();
    try {
      await use(scenario);
    } finally {
      await scenario.close();
    }
  },
  organizationInvitationExpiryScenario: async ({}, use) => {
    const scenario = new OrganizationInvitationExpiryScenario();
    try {
      await use(scenario);
    } finally {
      await scenario.close();
    }
  },
  contractingBusinessIdentityScenario: async ({}, use) => {
    const scenario = new ContractingBusinessIdentityScenario();
    try {
      await use(scenario);
    } finally {
      await scenario.close();
    }
  },
  authScenario: async ({ page }, use) => {
    const scenario = new AuthScenario(page);
    try {
      await use(scenario);
    } finally {
      await scenario.close();
    }
  },
});

export const { Given, When, Then, Before, After } = createBdd(test);
