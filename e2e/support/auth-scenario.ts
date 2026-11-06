import { randomUUID } from "node:crypto";
import type { Page, Request as PlaywrightRequest } from "@playwright/test";
import { createDatabase, withOrganization } from "@wyatt/db";
import { workspaceIdFromHost } from "@wyatt/organization/contracts";
import type { Principal } from "@wyatt/kernel";
import { createWyattApplication } from "@wyatt/service";

export class AuthScenario {
  private readonly personaId = randomUUID();
  private selectedPersonaId = this.personaId;
  private readonly baseURL = process.env.BETTER_AUTH_URL ?? "http://localhost:3000";
  private existingAccountEmail: string | undefined;
  private personaCookieSet = false;
  private emailMode: "matching" | "different" | "unverified" = "different";
  private pendingAuthorizationURL: string | undefined;
  private createdWorkspaceHost: string | undefined;
  private readonly createdWorkspaceHosts: string[] = [];
  private contactEmailAddress: string | undefined;
  private providerAuthorizationURL: string | undefined;
  private providerSignUpRequestBodies: string[] = [];

  private providerUserId: string | undefined;
  private releaseProviderAuthorization: (() => void) | undefined;
  private providerAuthorizationObserved: Promise<void> | undefined;
  private pendingWorkspaceSignIn: Promise<void> | undefined;
  constructor(private readonly page: Page) {}

  async prepareWorkspaceSignIn(): Promise<void> {
    await this.signUpWithProvider("development-github");
    await this.createWorkspaceForSignedInAccount();

    await this.signOut();
    const workspaceURL = this.getWorkspaceURL();
    const workspaceHost = new URL(workspaceURL).host;
    await this.page.goto(workspaceURL);
    await Promise.all([
      this.page.waitForURL((url) => url.host === workspaceHost && url.pathname === "/login"),
      this.page.getByRole("link", { name: "Sign in with GitHub or Discord" }).click(),
    ]);

    await this.pauseWorkspaceProviderAuthorization();
  }

  async prepareCrossOrganizationSignIn(): Promise<void> {
    await this.signUpWithProvider("development-github");
    await this.createWorkspaceForSignedInAccount();
    await this.signOut();

    this.secondaryPersonaId = randomUUID();
    await this.setDevelopmentPersonaCookie(this.secondaryPersonaId);
    await this.signUpWithProvider("development-github");
    await this.createWorkspaceForSignedInAccount();
    await this.signOut();

    await this.setDevelopmentPersonaCookie(this.personaId);
    const workspaceURL = this.getWorkspaceURL();
    const workspaceHost = new URL(workspaceURL).host;
    await this.page.goto(workspaceURL);
    await Promise.all([
      this.page.waitForURL((url) => url.host === workspaceHost && url.pathname === "/login"),
      this.page.getByRole("link", { name: "Sign in with GitHub or Discord" }).click(),
    ]);
    await this.pauseWorkspaceProviderAuthorization();
  }

  private async createWorkspaceForSignedInAccount(): Promise<void> {
    const sessionResponse = await this.page.request.get("/api/auth/get-session");
    if (!sessionResponse.ok()) throw new Error(`Wyatt could not read the test account session (${sessionResponse.status()})`);
    const session = await sessionResponse.json() as { user?: { id?: string; email?: string; emailVerified?: boolean } };
    const user = session.user;
    if (!user?.id || !user.email || user.emailVerified !== true) {
      throw new Error("The test provider did not create a verified Wyatt account");
    }
    this.providerUserId = user.id;

    const databaseUrl = process.env.DATABASE_APP_URL;
    const organizationBaseDomain = process.env.WYATT_ORGANIZATION_BASE_DOMAIN;
    if (!databaseUrl || !organizationBaseDomain) {
      throw new Error("DATABASE_APP_URL and WYATT_ORGANIZATION_BASE_DOMAIN are required for workspace sign-in setup");
    }
    const database = createDatabase(databaseUrl);
    try {
      const wyatt = createWyattApplication({ database, organizationBaseDomain });
      const workspace = await wyatt.bootstrap.organization.createWorkspace(
        { id: user.id as Principal["id"], kind: "user", permissions: ["organization.create"] },
        { name: "Auth Flow Workspace", primaryOperatingJurisdiction: "Ontario, Canada" },
      );
      if (!workspace.ok) throw new Error(`The test workspace could not be created (${workspace.error.code})`);
      this.createdWorkspaceHost = workspace.value.host;
      this.createdWorkspaceHosts.push(workspace.value.host);
    } finally {
      await database.close();
    }
  }

  private async pauseWorkspaceProviderAuthorization(): Promise<void> {
    let continueProviderAuthorization!: () => void;
    const providerAuthorizationGate = new Promise<void>((resolve) => {
      continueProviderAuthorization = resolve;
    });
    let observeProviderAuthorization!: () => void;
    this.providerAuthorizationObserved = new Promise<void>((resolve) => {
      observeProviderAuthorization = resolve;
    });
    this.releaseProviderAuthorization = continueProviderAuthorization;
    await this.page.route("**/api/dev-oauth/authorize**", async (route) => {
      observeProviderAuthorization();
      await providerAuthorizationGate;
      await route.continue();
    });
    this.pendingWorkspaceSignIn = this.page.getByRole("button", { name: "Sign up with GitHub" }).click();
    await this.providerAuthorizationObserved;
  }

  async confirmWorkspaceSignIn(): Promise<void> {
    const authorizationObserved = this.providerAuthorizationObserved;
    const pendingSignIn = this.pendingWorkspaceSignIn;
    if (!authorizationObserved || !pendingSignIn || !this.releaseProviderAuthorization) {
      throw new Error("The workspace provider sign-in was not started");
    }
    await authorizationObserved;
    this.releaseProviderAuthorization();
    await pendingSignIn;
    const workspaceHost = new URL(this.getWorkspaceURL()).host;
    const authHost = new URL(this.baseURL).host;
    await this.page.waitForURL((url) =>
      (url.host === workspaceHost && url.pathname === "/")
      || (url.host === authHost && url.pathname === "/settings/connected-accounts"),
      { timeout: 10_000 },
    );
    this.releaseProviderAuthorization = undefined;
    this.pendingWorkspaceSignIn = undefined;
    this.providerAuthorizationObserved = undefined;
    await this.page.unroute("**/api/dev-oauth/authorize**");
  }

  getWorkspaceURL(): string {
    const host = this.createdWorkspaceHost;
    if (!host) throw new Error("The auth scenario has no workspace host");
    const url = new URL("/", this.baseURL);
    url.hostname = host;
    return url.toString();
  }

  getMatchingVerifiedProviderEmail(): string {
    return `existing-${this.personaId}@wyatt.test`;
  }

  async authenticateWithProviderFromCurrentWorkspace(): Promise<void> {
    const currentURL = this.page.url();
    if (currentURL === "about:blank") throw new Error("The contractor invitation workspace must be open before provider sign-in");
    await this.setDevelopmentPersonaCookie(this.personaId, new URL("/", currentURL).toString());
    await this.setDevelopmentPersonaCookie(this.personaId);
    const authorizationRequest = this.page.waitForRequest((request) =>
      new URL(request.url()).pathname === "/api/dev-oauth/authorize",
    );
    const workspaceHost = new URL(currentURL).host;
    const invitationCallback = this.page.waitForURL((url) =>
      url.host === workspaceHost
      && (url.pathname === "/onboarding/contractor" || (url.pathname === "/login" && url.searchParams.has("error"))),
    );
    await this.page.getByRole("button", { name: "Sign up with GitHub" }).click();
    this.providerAuthorizationURL = (await authorizationRequest).url();
    await invitationCallback;
    const callbackResult = new URL(this.page.url());
    if (callbackResult.pathname !== "/onboarding/contractor") {
      throw new Error(`Wyatt did not accept the invitation after authentication (${callbackResult.searchParams.get("error") ?? callbackResult.pathname})`);
    }
    const response = await this.page.request.get(new URL("/api/auth/get-session", this.page.url()).toString());
    if (!response.ok()) throw new Error(`Wyatt could not read the contractor session (${response.status()})`);
    const session = await response.json() as { user?: { id?: string; email?: string; emailVerified?: boolean } };
    const user = session.user;
    if (!user?.id || user.email !== this.getMatchingVerifiedProviderEmail() || user.emailVerified !== true) {
      throw new Error("The provider did not authenticate the invitation's verified email");
    }
    this.providerUserId = user.id;
  }

  getProviderUserId(): string {
    if (!this.providerUserId) throw new Error("The auth scenario has no provider user ID");
    return this.providerUserId;
  }

  async useMatchingVerifiedEmail(): Promise<void> {
    await this.setEmailMode("matching");
  }

  async useDifferentVerifiedEmail(): Promise<void> {
    await this.setEmailMode("different");
  }
  async useUnverifiedProviderEmail(): Promise<void> {
    await this.setEmailMode("unverified");
  }


  private async setEmailMode(mode: "matching" | "different" | "unverified"): Promise<void> {
    this.emailMode = mode;
    if (!this.personaCookieSet) return;
    await this.page.context().addCookies([{
      name: "wyatt-dev-email-mode",
      value: mode,
      url: new URL("/", this.baseURL).toString(),
      sameSite: "Lax",
    }]);
  }

  async signIn(providerId: string): Promise<void> {
    await this.beginSignIn(providerId);
    await this.completeSignIn();
  }

  async signUpWithProvider(providerId: "development-github" | "development-discord"): Promise<void> {
    const providerName = providerId === "development-github" ? "GitHub" : "Discord";
    await this.setDevelopmentPersonaCookie();
    await this.page.goto("/login");
    const appOrigin = new URL(this.baseURL).origin;
    const applicationRequestBodies: string[] = [];
    const recordApplicationRequest = (request: PlaywrightRequest): void => {
      if (request.method() !== "POST" || new URL(request.url()).origin !== appOrigin) return;
      const body = request.postData();
      if (body) applicationRequestBodies.push(body);
    };
    this.page.on("request", recordApplicationRequest);
    try {
      const providerAuthorizationRequest = this.page.waitForRequest((request) =>
        new URL(request.url()).pathname === "/api/dev-oauth/authorize",
      );
      const returnedToAccountSettings = this.page.waitForURL((url) => url.pathname === "/settings/connected-accounts");
      await this.page.getByRole("button", { name: `Sign up with ${providerName}` }).click();
      const authorizationRequest = await providerAuthorizationRequest;
      await returnedToAccountSettings;
      this.providerAuthorizationURL = authorizationRequest.url();
      this.providerSignUpRequestBodies = applicationRequestBodies;
    } finally {
      this.page.off("request", recordApplicationRequest);
    }
  }

  async beginSignIn(providerId: string): Promise<void> {
    await this.setDevelopmentPersonaCookie();
    await this.page.goto("/");
    const response = await this.page.evaluate(async ({ provider, callbackURL, errorCallbackURL }) => {
      const result = await fetch("/api/auth/sign-in/social", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ provider, callbackURL, errorCallbackURL }),
        credentials: "include",
      });
      return { status: result.status, body: await result.text() };
    }, { provider: providerId, callbackURL: "/settings/connected-accounts", errorCallbackURL: "/login" });
    if (response.status < 200 || response.status >= 300) {
      throw new Error(`Wyatt sign-in could not start (${response.status}): ${response.body}`);
    }

    let payload: unknown;
    try {
      payload = JSON.parse(response.body);
    } catch {
      throw new Error("Wyatt sign-in returned an invalid provider authorization response");
    }
    if (!payload || typeof payload !== "object" || !("url" in payload) || typeof payload.url !== "string") {
      throw new Error("Wyatt sign-in did not return a provider authorization URL");
    }
    this.pendingAuthorizationURL = payload.url;
  }

  async completeSignIn(): Promise<void> {
    const authorizationURL = this.pendingAuthorizationURL;
    if (!authorizationURL) throw new Error("Wyatt sign-in was not started");
    this.pendingAuthorizationURL = undefined;
    const returnedToAccountSettings = this.page.waitForURL((url) => url.pathname === "/settings/connected-accounts");
    await this.page.goto(new URL(authorizationURL, this.baseURL).toString());
    await returnedToAccountSettings;
  }

  async returnProviderError(errorCode: string, description: string): Promise<void> {
    const authorizationURL = this.pendingAuthorizationURL;
    if (!authorizationURL) throw new Error("Wyatt sign-in was not started");
    this.pendingAuthorizationURL = undefined;

    const providerURL = new URL(authorizationURL, this.baseURL);
    const callbackValue = providerURL.searchParams.get("redirect_uri");
    const state = providerURL.searchParams.get("state");
    if (!callbackValue || !state) throw new Error("The provider authorization request is missing its callback state");

    const callbackURL = new URL(callbackValue);
    callbackURL.searchParams.set("error", errorCode);
    callbackURL.searchParams.set("error_description", description);
    callbackURL.searchParams.set("state", state);
    await this.page.route("**/api/dev-oauth/authorize**", (route) =>
      route.fulfill({ status: 302, headers: { location: callbackURL.toString() } }),
    );

    try {
      await this.page.goto(providerURL.toString());
      await this.page.waitForURL((url) => url.searchParams.get("error") === errorCode);
    } finally {
      await this.page.unroute("**/api/dev-oauth/authorize**");
    }
  }

  async hasSignedInSession(): Promise<boolean> {
    const response = await this.page.request.get(new URL("/api/auth/get-session", this.baseURL).toString());
    if (!response.ok()) throw new Error(`Wyatt could not read the test account session (${response.status()})`);
    return (await response.json()) !== null;
  }

  async rememberExistingAccount(): Promise<void> {
    const text = await this.page.getByText(/^Signed in as /).textContent();
    const email = text?.match(/^Signed in as (.+)$/)?.[1];
    if (!email) throw new Error("Wyatt did not show the signed-in account email");
    this.existingAccountEmail = email;
    const response = await this.page.request.get(new URL("/api/auth/get-session", this.baseURL).toString());
    if (!response.ok()) throw new Error(`Wyatt could not read the existing account session (${response.status()})`);
    const session = await response.json() as { user?: { id?: string } };
    if (!session.user?.id) throw new Error("Wyatt did not return an ID for the signed-in account");
    this.providerUserId = session.user.id;
  }

  getExistingAccountEmail(): string {
    if (!this.existingAccountEmail) throw new Error("The existing Wyatt account email was not captured");
    return this.existingAccountEmail;
  }
  getContactEmailAddress(): string {
    this.contactEmailAddress ??= `contact-${this.personaId}@wyatt.test`;
    return this.contactEmailAddress;
  }
  getProviderAuthorizationURL(): string {
    if (!this.providerAuthorizationURL) throw new Error("No provider authorization request was recorded");
    return this.providerAuthorizationURL;
  }

  getProviderSignUpRequestBodies(): readonly string[] {
    return this.providerSignUpRequestBodies;
  }

  async waitForEmailVerificationLink(email: string, subject?: string): Promise<string> {
    const mailboxURL = process.env.MAILPIT_API_URL;
    if (!mailboxURL) throw new Error("MAILPIT_API_URL is required to read verification emails");

    const searchURL = new URL("/api/v1/search", mailboxURL);
    searchURL.searchParams.set("query", subject ? `to:${email} subject:"${subject}"` : `to:${email}`);
    const deadline = Date.now() + 10_000;

    while (Date.now() < deadline) {
      const searchResponse = await fetch(searchURL);
      if (!searchResponse.ok) throw new Error(`Mailpit could not search for verification email (${searchResponse.status})`);
      const search = await searchResponse.json() as { messages?: readonly { ID?: string }[] };
      const messageId = search.messages?.[0]?.ID;
      if (messageId) {
        const messageResponse = await fetch(new URL(`/api/v1/message/${encodeURIComponent(messageId)}`, mailboxURL));
        if (!messageResponse.ok) throw new Error(`Mailpit could not read verification email (${messageResponse.status})`);
        const message = await messageResponse.json() as { HTML?: string; Text?: string };
        const body = `${message.Text ?? ""}\n${message.HTML ?? ""}`;
        const rawURL = body.match(/https?:\/\/[^\s"'<>]+/)?.[0];
        if (!rawURL) throw new Error("The contact-email message did not contain a verification link");
        const verificationURL = new URL(rawURL.replace(/&amp;/g, "&"));
        if (verificationURL.origin !== new URL(this.baseURL).origin) {
          throw new Error("The contact-email verification link used an untrusted host");
        }
        return verificationURL.toString();
      }

      await new Promise<void>((resolve) => setTimeout(resolve, 100));
    }

    throw new Error(`No contact-email verification message arrived for ${email}`);
  }


  async startLinkingDiscord(): Promise<void> {
    await this.page.getByRole("button", { name: "Link Discord" }).click();
  }

  async waitForDiscordLink(): Promise<void> {
    await this.page.waitForURL((url) =>
      url.pathname === "/settings/connected-accounts" && url.searchParams.get("linked") === "development-discord",
    );
  }

  async signOut(): Promise<void> {
    const signOutResponse = this.page.waitForResponse((response) =>
      new URL(response.url()).pathname === "/api/auth/sign-out" && response.request().method() === "POST",
    );
    await Promise.all([
      signOutResponse,
      this.page.getByRole("button", { name: "Sign out" }).click(),
    ]);
  }

  async signInWithLinkedDiscord(): Promise<string> {
    const existingEmail = this.getExistingAccountEmail();
    await this.signOut();
    await this.signIn("development-discord");
    return existingEmail;
  }

  rememberWorkspaceHost(host: string): void {
    this.createdWorkspaceHost = host;
    if (!this.createdWorkspaceHosts.includes(host)) this.createdWorkspaceHosts.push(host);
  }

  async close(): Promise<void> {
    this.releaseProviderAuthorization?.();
    await this.pendingWorkspaceSignIn?.catch(() => undefined);
    await this.page.unroute("**/api/dev-oauth/authorize**");
    await this.removeCreatedWorkspace();
    await this.removeContactEmailMessages();
    if (process.env.WYATT_AUTH_DEV_PROVIDER !== "true") return;
    for (const personaId of [this.personaId, this.secondaryPersonaId].filter((id): id is string => id !== undefined)) {
      const response = await this.page.request.delete(new URL("/api/dev-oauth/persona", this.baseURL).toString(), {
        data: { personaId },
      });
      if (!response.ok() && response.status() !== 404) {
        throw new Error(`Development identity cleanup failed (${response.status()})`);
      }
    }
  }

  private async removeCreatedWorkspace(): Promise<void> {
    const hosts = this.createdWorkspaceHosts.length > 0
      ? this.createdWorkspaceHosts
      : [this.createdWorkspaceHost ?? new URL(this.page.url()).host];
    const baseDomain = process.env.WYATT_ORGANIZATION_BASE_DOMAIN;
    if (!baseDomain) throw new Error("WYATT_ORGANIZATION_BASE_DOMAIN is required for workspace test cleanup");
    const organizationIds = [...new Set(hosts
      .map((host) => workspaceIdFromHost(host, baseDomain))
      .filter((id): id is NonNullable<typeof id> => id !== undefined))];
    if (organizationIds.length === 0) return;

    const ownerUrl = process.env.DATABASE_OWNER_URL;
    if (!ownerUrl) throw new Error("DATABASE_OWNER_URL is required for workspace test cleanup");
    const database = createDatabase(ownerUrl);
    try {
      for (const organizationId of organizationIds) {
        await withOrganization(database, { organizationId }, async (_transaction, client) => {
          await client.query("DELETE FROM organization.workspaces WHERE organization_id=$1", [organizationId]);
        });
      }
    } finally {
      await database.close();
    }
  }
  private async removeContactEmailMessages(): Promise<void> {
    if (!this.contactEmailAddress) return;
    const mailboxURL = process.env.MAILPIT_API_URL;
    if (!mailboxURL) throw new Error("MAILPIT_API_URL is required to clean up contact-email messages");

    const searchURL = new URL("/api/v1/search", mailboxURL);
    searchURL.searchParams.set("query", `to:${this.contactEmailAddress}`);
    const response = await fetch(searchURL, { method: "DELETE" });
    if (!response.ok) throw new Error(`Mailpit could not delete contact-email messages (${response.status})`);
  }

  private async setDevelopmentPersonaCookie(
    personaId = this.selectedPersonaId,
    cookieURL = new URL("/", this.baseURL).toString(),
  ): Promise<void> {
    this.selectedPersonaId = personaId;
    await this.page.context().addCookies([
      {
        name: "wyatt-dev-persona",
        value: personaId,
        url: cookieURL,
        sameSite: "Lax",
      },
      {
        name: "wyatt-dev-email-mode",
        value: this.emailMode,
        url: cookieURL,
        sameSite: "Lax",
      },
    ]);
    this.personaCookieSet = true;
  }
}
