import { randomUUID } from "node:crypto";
import { createDatabase, withOrganization } from "@wyatt/db";
import type { Database } from "@wyatt/db";
import type { ExecutionContext, OrganizationId, Principal } from "@wyatt/kernel";
import type { WorkspaceRoleId } from "@wyatt/access/contracts";
import { workspaceHost, type Workspace } from "@wyatt/organization/contracts";
import { accessMigrations } from "@wyatt/access/migrations";
import { organizationMigrations } from "@wyatt/organization/migrations";
import { workforceMigrations } from "@wyatt/workforce/migrations";
import { timekeepingMigrations } from "@wyatt/timekeeping/migrations";
import { onboardingMigrations } from "@wyatt/onboarding/migrations";
import { migrateModule } from "@wyatt/db/migrate";
import { createWyattApplication, type WyattApplication } from "@wyatt/service";
import type { Page } from "@playwright/test";
import type { AuthScenario } from "./auth-scenario";

/** Real, persisted tenant setup for the signed-in dashboard acceptance scenarios. */
export class DashboardAcceptanceScenario {
  wyatt?: WyattApplication;
  actor?: ExecutionContext;
  owner?: ExecutionContext;
  private ownerDatabase?: Database;
  private appDatabase?: ReturnType<typeof createDatabase>;
  private readonly organizationIds: OrganizationId[] = [];
  private dashboardURL?: string;
  private peerPrincipal?: Principal;

  async signIn(page: Page, authScenario: AuthScenario, roleId: WorkspaceRoleId = "employee"): Promise<string> {
    await authScenario.useMatchingVerifiedEmail();
    await authScenario.signUpWithProvider("development-github");
    const response = await page.request.get("/api/auth/get-session");
    if (!response.ok()) throw new Error(`Could not read verified dashboard account (${response.status()})`);
    const session = await response.json() as { user?: { id?: string; email?: string; emailVerified?: boolean } };
    const user = session.user;
    if (!user?.id || !user.email || user.emailVerified !== true) {
      throw new Error("Dashboard acceptance requires a verified provider account");
    }
    await this.provisionLinkedEmployee({ id: user.id, email: user.email }, roleId);
    await this.open(page);
    return this.url;
  }

  async provisionLinkedEmployee(employee: { id: string; email: string }, roleId: WorkspaceRoleId = "employee"): Promise<string> {
    const ownerUrl = process.env.DATABASE_OWNER_URL;
    const appUrl = process.env.DATABASE_APP_URL;
    const baseDomain = process.env.WYATT_ORGANIZATION_BASE_DOMAIN ?? "localtest.me";
    if (!ownerUrl || !appUrl) throw new Error("DATABASE_OWNER_URL and DATABASE_APP_URL are required for dashboard acceptance setup");

    await migrateModule(ownerUrl, "organization", organizationMigrations);
    await migrateModule(ownerUrl, "workforce", workforceMigrations);
    await migrateModule(ownerUrl, "access", accessMigrations);
    await migrateModule(ownerUrl, "timekeeping", timekeepingMigrations);
    await migrateModule(ownerUrl, "onboarding", onboardingMigrations);
    this.ownerDatabase = createDatabase(ownerUrl);
    this.appDatabase = createDatabase(appUrl);
    const wyatt = createWyattApplication({ database: this.appDatabase, organizationBaseDomain: baseDomain });
    this.wyatt = wyatt;

    const administrator: Principal = {
      id: `dashboard-admin-${randomUUID()}` as Principal["id"],
      kind: "user",
      verifiedContactEmail: `dashboard-admin-${randomUUID()}@wyatt.test`,
      permissions: [
        "organization.create",
        "workforce.employee_profile.create",
        "workforce.employee_profile.account_link",
        "timekeeping.time_away.policy.register",
        "timekeeping.time_away.assignment.create",
        "onboarding.employee.prepare",
      ],
    };
    const created = await wyatt.bootstrap.organization.createWorkspace(administrator, {
      name: "Harbor Works",
      primaryOperatingJurisdiction: "Ontario, Canada",
    });
    if (!created.ok) throw new Error(`Could not provision dashboard workspace (${created.error.code})`);
    const workspace = created.value as Workspace;
    this.organizationIds.push(workspace.id);
    const adminContext: ExecutionContext = { organizationId: workspace.id, principal: administrator, now: new Date() };
    this.owner = adminContext;

    const profile = await wyatt.modules.workforce.createEmployeeProfile(adminContext, {
      personId: randomUUID(),
      role: "Staff",
      managerId: "dashboard-acceptance-manager",
      engagementCategory: "employee",
      occupation: "Office administrator",
      jobTitle: "Office administrator",
    });
    if (!profile.ok) throw new Error(`Could not provision employee profile (${profile.error.code})`);
    const employeePrincipal = {
      id: employee.id as Principal["id"],
      kind: "user" as const,
      verifiedContactEmail: employee.email,
      permissions: [],
    };
    const linked = await wyatt.modules.workforce.linkEmployeeProfileAccount(adminContext, {
      employeeProfileId: profile.value.id,
      employeePrincipalId: employeePrincipal.id,
    });
    if (!linked.ok) throw new Error(`Could not link employee account (${linked.error.code})`);

    const peerPrincipal: Principal = {
      id: `dashboard-peer-${randomUUID()}` as Principal["id"],
      kind: "user",
      verifiedContactEmail: `dashboard-peer-${randomUUID()}@wyatt.test`,
      permissions: [],
    };
    const peerProfile = await wyatt.modules.workforce.createEmployeeProfile(adminContext, {
      personId: randomUUID(),
      role: "Staff",
      managerId: "dashboard-acceptance-manager",
      engagementCategory: "employee",
      occupation: "Office administrator",
      jobTitle: "Office administrator",
    });
    if (!peerProfile.ok) throw new Error(`Could not provision peer employee profile (${peerProfile.error.code})`);
    const peerLinked = await wyatt.modules.workforce.linkEmployeeProfileAccount(adminContext, {
      employeeProfileId: peerProfile.value.id,
      employeePrincipalId: peerPrincipal.id,
    });
    if (!peerLinked.ok) throw new Error(`Could not link peer employee account (${peerLinked.error.code})`);
    this.peerPrincipal = peerPrincipal;

    for (const peerRole of ["employee", "hr-reviewer"] as const) {
      const peerGrant = await wyatt.modules.access.grantWorkspaceRole(adminContext, {
        targetPrincipalId: peerPrincipal.id,
        roleId: peerRole,
      });
      if (!peerGrant.ok) throw new Error(`Could not grant peer role ${peerRole} (${peerGrant.error.code})`);
    }
    const peerPermissions = await wyatt.modules.access.getOwnWorkspacePermissions({
      ...adminContext,
      principal: peerPrincipal,
    }, {});
    if (!peerPermissions.ok) throw new Error(`Could not resolve peer access (${peerPermissions.error.code})`);
    this.peerPrincipal = { ...peerPrincipal, permissions: peerPermissions.value };

    const role = await wyatt.modules.access.grantWorkspaceRole(adminContext, {
      targetPrincipalId: employeePrincipal.id,
      roleId,
    });
    if (!role.ok) throw new Error(`Could not grant employee dashboard access (${role.error.code})`);
    const resolvedPermissions = await wyatt.modules.access.getOwnWorkspacePermissions({
      ...adminContext,
      principal: employeePrincipal,
    }, {});
    if (!resolvedPermissions.ok) throw new Error(`Could not resolve employee dashboard access (${resolvedPermissions.error.code})`);
    this.actor = { ...adminContext, principal: { ...employeePrincipal, permissions: resolvedPermissions.value } };
    const policy = await wyatt.modules.timekeeping.registerTimeAwayPolicy(adminContext, {
      policyReference: "paid-time-off",
    });
    if (!policy.ok) throw new Error(`Could not register the time-off policy (${policy.error.code})`);

    const host = workspaceHost(workspace.id, baseDomain);
    const appOrigin = process.env.WYATT_E2E_AUTH_URL ?? process.env.BETTER_AUTH_URL ?? "http://localhost:3101";
    const url = new URL("/dashboard", appOrigin);
    url.hostname = host;
    this.dashboardURL = url.toString();
    return this.dashboardURL;
  }

  get url(): string {
    if (!this.dashboardURL) throw new Error("Provision the linked employee workspace first");
    return this.dashboardURL;
  }

  async open(page: Page): Promise<void> {
    await page.goto(this.url);
  }

  async createWorkspace(name: string): Promise<ExecutionContext> {
    if (!this.wyatt || !this.owner) throw new Error("Provision the dashboard workspace first");
    const administrator: Principal = {
      id: `dashboard-admin-${randomUUID()}` as Principal["id"],
      kind: "user",
      verifiedContactEmail: `dashboard-admin-${randomUUID()}@wyatt.test`,
      permissions: ["organization.create"],
    };
    const created = await this.wyatt.bootstrap.organization.createWorkspace(administrator, {
      name,
      primaryOperatingJurisdiction: "Ontario, Canada",
    });
    if (!created.ok) throw new Error(`Could not provision workspace ${name} (${created.error.code})`);
    const workspace = created.value as Workspace;
    this.organizationIds.push(workspace.id);
    return { organizationId: workspace.id, principal: administrator, now: new Date() };
  }

  peer(): Principal {
    if (!this.peerPrincipal) throw new Error("Provision the linked employee first");
    return this.peerPrincipal;
  }

  async close(): Promise<void> {
    const owner = this.ownerDatabase;
    try {
      if (owner) {
        for (const organizationId of this.organizationIds.reverse()) {
          await withOrganization(owner, { organizationId }, async (_transaction, client) => {
            await client.query("DELETE FROM timekeeping.time_away_requests WHERE organization_id = $1", [organizationId]);
            await client.query("DELETE FROM timekeeping.time_away_policies WHERE organization_id = $1", [organizationId]);
            await client.query("DELETE FROM access.workspace_role_events WHERE organization_id = $1", [organizationId]);
            await client.query("DELETE FROM workforce.employee_profile_account_links WHERE organization_id = $1", [organizationId]);
            await client.query("DELETE FROM workforce.employee_profiles WHERE organization_id = $1", [organizationId]);
            await client.query("DELETE FROM organization.workspaces WHERE organization_id = $1", [organizationId]);
          });
        }
      }
    } finally {
      await Promise.all([owner?.close(), this.appDatabase?.close()]);
      this.owner = undefined;
      this.wyatt = undefined;
      this.actor = undefined;
      this.peerPrincipal = undefined;
    }
  }
}
