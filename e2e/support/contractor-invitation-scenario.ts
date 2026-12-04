import { createHash, randomUUID } from 'node:crypto';
import { createDatabase, withOrganization, type Database } from '@wyatt/db';
import { migrateModule } from '@wyatt/db/migrate';
import { accessMigrations } from '@wyatt/access/migrations';
import type { ExecutionContext, Result } from '@wyatt/kernel';
import type { ContractorInvitation } from '@wyatt/onboarding';
import { onboardingMigrations } from '@wyatt/onboarding/migrations';
import { organizationMigrations } from '@wyatt/organization/migrations';
import { workforceMigrations } from '@wyatt/workforce/migrations';
import { createWyattApplication, type WyattApplication } from '@wyatt/service';
import { handlers } from '../../apps/worker/src/handlers.js';
import { runWorker } from '../../apps/worker/src/main.js';

interface InvitationEmail {
  readonly id: string;
  readonly body: string;
}

export class ContractorInvitationScenario {
  private readonly mailboxId = randomUUID();
  private destinationEmail?: string;
  private invitedWorkspaceHost?: string;
  private unrelatedOrganizationId?: ExecutionContext['organizationId'];
  private unrelatedWorkspaceHost?: string;
  private ownerDatabase?: Database;
  private database?: Database;
  private wyatt?: WyattApplication;
  private context?: ExecutionContext;
  private organizationCreated = false;
  private configuredExpiryDays?: number;
  private invitationResult?: Result<ContractorInvitation>;
  private invitationAttempts: Result<ContractorInvitation>[] = [];
  private previousInvitationEmail?: InvitationEmail;
  private resentInvitationEmail?: InvitationEmail;
  private expiryBeforeResend?: string;
  private membershipWorkerController?: AbortController;
  private membershipWorker?: Promise<void>;
  async createPreApprovedOrganization(): Promise<void> {
    const ownerUrl = process.env.DATABASE_OWNER_URL;
    const appUrl = process.env.DATABASE_APP_URL;
    const workerUrl = process.env.WORKER_DATABASE_URL;
    const organizationBaseDomain = process.env.WYATT_ORGANIZATION_BASE_DOMAIN;
    if (!ownerUrl || !appUrl || !workerUrl || !organizationBaseDomain) {
      throw new Error('DATABASE_OWNER_URL, DATABASE_APP_URL, WORKER_DATABASE_URL, and WYATT_ORGANIZATION_BASE_DOMAIN are required for contractor invitation scenarios');
    }
    await migrateModule(ownerUrl, 'organization', organizationMigrations);
    await migrateModule(ownerUrl, 'access', accessMigrations);
    await migrateModule(ownerUrl, 'workforce', workforceMigrations);
    await migrateModule(ownerUrl, 'onboarding', onboardingMigrations);
    this.ownerDatabase = createDatabase(ownerUrl);
    this.database = createDatabase(appUrl);
    this.wyatt = createWyattApplication({ database: this.database, organizationBaseDomain });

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
    this.invitedWorkspaceHost = created.value.host;
    this.context = {
      organizationId: created.value.id,
      principal: { ...creator, permissions: [] },
      now: new Date('2026-01-01T00:00:00.000Z'),
    };
  }

  isolateServiceRecipient(email: string): string {
    return email.replace('@', `+${this.mailboxId}@`);
  }

  async createUnrelatedOrganization(): Promise<void> {
    if (!this.wyatt) throw new Error('Given step must create the invitation organization first');
    const created = await this.wyatt.bootstrap.organization.createWorkspace({
      id: randomUUID() as ExecutionContext['principal']['id'],
      kind: 'user',
      permissions: ['organization.create'],
    }, {
      name: 'Unrelated Workspace',
      primaryOperatingJurisdiction: 'United States',
    });
    if (!created.ok) throw new Error('Given step must create an unrelated workspace for the access boundary check');
    this.unrelatedOrganizationId = created.value.id;
    this.unrelatedWorkspaceHost = created.value.host;
  }

  setCurrentTime(now: Date): void {
    if (!this.context) throw new Error('Given step must create the invitation organization before setting its time');
    this.context = { ...this.context, now };
  }

  getInvitedWorkspaceURL(pathname = '/'): string {
    if (!this.invitedWorkspaceHost) throw new Error('The invited organization host has not been created');
    return this.urlForWorkspaceHost(this.invitedWorkspaceHost, pathname);
  }

  getUnrelatedWorkspaceURL(pathname = '/'): string {
    if (!this.unrelatedWorkspaceHost) throw new Error('The unrelated organization host has not been created');
    return this.urlForWorkspaceHost(this.unrelatedWorkspaceHost, pathname);
  }

  async startMembershipWorker(): Promise<void> {
    if (this.membershipWorkerController) return;
    const workerUrl = process.env.WORKER_DATABASE_URL;
    const appUrl = process.env.DATABASE_APP_URL;
    if (!workerUrl || !appUrl) throw new Error('WORKER_DATABASE_URL and DATABASE_APP_URL are required for contractor membership processing');
    const controller = new AbortController();
    this.membershipWorkerController = controller;
    this.membershipWorker = runWorker(workerUrl, appUrl, handlers, controller.signal);
  }

  private urlForWorkspaceHost(host: string, pathname: string): string {
    const baseURL = process.env.BETTER_AUTH_URL ?? 'http://localhost:3000';
    const url = new URL(pathname, baseURL);
    url.hostname = host;
    return url.toString();
  }

  async isMemberOfInvitedOrganization(principalId: string): Promise<boolean> {
    return this.context
      ? this.hasOrganizationMembership(this.context.organizationId, principalId)
      : false;
  }

  async isMemberOfUnrelatedOrganization(principalId: string): Promise<boolean> {
    return this.unrelatedOrganizationId
      ? this.hasOrganizationMembership(this.unrelatedOrganizationId, principalId)
      : false;
  }

  private async hasOrganizationMembership(organizationId: ExecutionContext['organizationId'], principalId: string): Promise<boolean> {
    if (!this.database) return false;
    return withOrganization(this.database, { organizationId }, async (_transaction, client) => {
      const result = await client.query(
        'SELECT principal_id FROM access.contractor_memberships WHERE organization_id=$1 AND principal_id=$2',
        [organizationId, principalId],
      );
      return result.rowCount === 1;
    });
  }

  async recordBusinessIdentity(): Promise<void> {
    if (!this.wyatt || !this.context) throw new Error('Given step must create the pre-approved organization first');
    const result = await this.wyatt.modules.onboarding.recordContractingBusinessIdentity(this.context, {
      legalName: 'Pine & Alder Studio',
      businessAddress: '17 Example Way, Denver, CO 80202',
    });
    if (!result.ok) throw new Error('Given step must record the contracting business identity before inviting a contractor');
  }

  async configureExpiry(expiryDays: number): Promise<void> {
    if (!this.wyatt || !this.context) throw new Error('Given step must create the pre-approved organization first');
    const result = await this.wyatt.modules.organization.configureContractorInvitationExpiry(this.context, { expiryDays });
    if (!result.ok) throw new Error('Given step must configure the contractor invitation expiry before issuing an invitation');
    this.configuredExpiryDays = result.value.expiryDays;
  }
  get expiryDays(): number | undefined {
    return this.configuredExpiryDays;
  }

  async issueInvitation(contractorName: string, email: string): Promise<void> {
    if (!this.wyatt || !this.context) throw new Error('Given steps must establish the organization, business identity, and expiry first');
    this.destinationEmail = email.trim().toLowerCase();
    this.invitationResult = await this.wyatt.modules.onboarding.issueContractorInvitation(this.context, {
      contractorName,
      destinationEmail: this.destinationEmail,
    });
    this.invitationAttempts.push(this.invitationResult);
  }

  async resendPendingInvitation(): Promise<void> {
    if (!this.wyatt || !this.context) throw new Error('Given steps must create the pending invitation first');
    const original = this.invitationAttempts.find((attempt) => attempt.ok);
    if (!original?.ok) throw new Error('Given step must create the original pending invitation');
    this.previousInvitationEmail = await this.runInvitationWorker(original.value.id);
    const before = await this.readPendingInvitation() as { readonly expires_at?: Date | string } | undefined;
    if (!before?.expires_at) throw new Error('Given step must persist the original invitation expiry');
    this.expiryBeforeResend = new Date(before.expires_at).toISOString();
    this.invitationResult = await this.wyatt.modules.onboarding.resendContractorInvitation(this.context, {
      invitationId: original.value.id,
    });
    this.invitationAttempts.push(this.invitationResult);
    if (!this.invitationResult.ok) return;
    this.resentInvitationEmail = await this.runInvitationWorker(this.invitationResult.value.id, this.previousInvitationEmail?.id);
  }

  get invitationLinkBodies(): readonly string[] {
    return [this.previousInvitationEmail?.body, this.resentInvitationEmail?.body].filter((body): body is string => body !== undefined);
  }

  async invitationExpiryWasPreserved(): Promise<boolean> {
    const current = await this.readPendingInvitation();
    if (!current || typeof current !== 'object' || !('expires_at' in current)) return false;
    const expiresAt = current.expires_at;
    if (!(typeof expiresAt === 'string' || expiresAt instanceof Date)) return false;
    return new Date(expiresAt).toISOString() === this.expiryBeforeResend;
  }

  async resentLinkMatchesStoredTokenAndReplacesOriginal(): Promise<boolean> {
    if (!this.context || !this.database) return false;
    const bodies = this.invitationLinkBodies;
    const original = this.invitationAttempts.find((attempt) => attempt.ok);
    if (bodies.length !== 2 || !original?.ok) return false;
    const tokenFrom = (body: string) => {
      const link = body.match(/https?:\/\/[^\s"'<>]+/)?.[0];
      return link ? new URL(link.replace(/&amp;/g, '&')).searchParams.get('invitation') : null;
    };
    const originalToken = tokenFrom(bodies[0]!);
    const resentToken = tokenFrom(bodies[1]!);
    if (!originalToken || !resentToken || originalToken === resentToken) return false;
    const currentHash = await withOrganization(this.database, this.context, async (_transaction, client) => {
      const result = await client.query<{ token_hash: Buffer }>(
        'SELECT token_hash FROM onboarding.contractor_invitations WHERE organization_id=$1 AND id=$2',
        [this.context!.organizationId, original.value.id],
      );
      return result.rows[0]?.token_hash;
    });
    return currentHash !== undefined
      && currentHash.equals(createHash('sha256').update(resentToken).digest())
      && !currentHash.equals(createHash('sha256').update(originalToken).digest());
  }

  async issueExistingInvitation(contractorName: string, email: string): Promise<void> {
    await this.issueInvitation(contractorName, email);
    if (!this.invitationResult?.ok) throw new Error('Given step must create the original pending contractor invitation');
  }

  async findInvitationEmail(): Promise<{ readonly body: string } | undefined> {
    if (!this.context || !this.database) throw new Error('Given steps must create the invitation scenario first');
    const original = this.invitationAttempts.find((attempt) => attempt.ok);
    return original?.ok ? this.runInvitationWorker(original.value.id) : undefined;
  }

  async getInvitationLink(): Promise<string | undefined> {
    const email = await this.findInvitationEmail();
    const rawLink = email?.body.match(/https?:\/\/[^\s"'<>]+/)?.[0];
    if (!rawLink) return undefined;
    return new URL(rawLink.replace(/&amp;/g, '&')).toString();
  }

  async readPendingInvitation(): Promise<unknown> {
    if (!this.database || !this.context) return undefined;
    const original = this.invitationAttempts.find((attempt) => attempt.ok);
    if (!original?.ok) return undefined;
    return withOrganization(this.database, this.context, async (_transaction, client) => {
      const result = await client.query(
        `SELECT id, contractor_name, destination_email, status, expires_at
         FROM onboarding.contractor_invitations
         WHERE organization_id=$1 AND id=$2`,
        [this.context!.organizationId, original.value.id],
      );
      return result.rows[0];
    });
  }

  async readPendingInvitations(): Promise<readonly unknown[]> {
    if (!this.database || !this.context) return [];
    return withOrganization(this.database, this.context, async (_transaction, client) => {
      const result = await client.query(
        `SELECT contractor_name, destination_email, status
         FROM onboarding.contractor_invitations
         WHERE organization_id=$1 AND status='pending'`,
        [this.context!.organizationId],
      );
      return result.rows;
    });
  }

  async readInvitationOutboxEventCount(): Promise<number> {
    if (!this.database || !this.context) return 0;
    return withOrganization(this.database, this.context, async (_transaction, client) => {
      const result = await client.query<{ count: string }>(
        `SELECT count(*)::text AS count
         FROM platform.outbox
         WHERE organization_id=$1 AND event_type='onboarding.contractor-invitation-issued.v1'`,
        [this.context!.organizationId],
      );
      return Number(result.rows[0]?.count ?? 0);
    });
  }

  async countInvitationEmails(): Promise<number> {
    const mailboxURL = process.env.MAILPIT_API_URL;
    if (!mailboxURL) throw new Error('MAILPIT_API_URL is required for contractor invitation scenarios');
    if (!this.destinationEmail) throw new Error('Given steps must establish the invitation recipient');
    const searchURL = new URL('/api/v1/search', mailboxURL);
    searchURL.searchParams.set('query', `to:${this.destinationEmail}`);
    const response = await fetch(searchURL);
    if (!response.ok) throw new Error(`Mailpit could not count contractor invitation emails (${response.status})`);
    const search = await response.json() as { messages?: readonly unknown[] };
    return search.messages?.length ?? 0;
  }

  get attempts(): readonly Result<ContractorInvitation>[] {
    return this.invitationAttempts;
  }

  get result(): Result<ContractorInvitation> | undefined {
    return this.invitationResult;
  }


  async close(): Promise<void> {
    const ownerDatabase = this.ownerDatabase;
    const databases = [ownerDatabase, this.database];
    const context = this.context;
    try {
      await this.stopMembershipWorker();
      if (ownerDatabase) {
        const organizationIds: ExecutionContext['organizationId'][] = [];
        if (this.organizationCreated && context) organizationIds.push(context.organizationId);
        if (this.unrelatedOrganizationId) organizationIds.push(this.unrelatedOrganizationId);
        for (const organizationId of organizationIds) {
          await withOrganization(ownerDatabase, { organizationId }, async (_transaction, client) => {
            await client.query('DELETE FROM platform.inbox WHERE organization_id=$1', [organizationId]);
            await client.query('DELETE FROM platform.outbox WHERE organization_id=$1', [organizationId]);
            await client.query('DELETE FROM platform.jobs WHERE organization_id=$1', [organizationId]);
            await client.query('DELETE FROM platform.deliveries WHERE organization_id=$1', [organizationId]);
            await client.query('DELETE FROM organization.workspaces WHERE organization_id=$1', [organizationId]);
          });
        }
      }
    } finally {
      await Promise.all(databases.map((database) => database?.close()));
      await this.removeInvitationMessages();
    }
  }

  private async stopMembershipWorker(): Promise<void> {
    this.membershipWorkerController?.abort();
    await this.membershipWorker;
    this.membershipWorkerController = undefined;
    this.membershipWorker = undefined;
  }

  private async runInvitationWorker(invitationId: string, previousMessageId?: string): Promise<InvitationEmail | undefined> {
    if (!this.database || !this.context) return undefined;
    if (!this.destinationEmail) throw new Error('Given steps must establish the invitation recipient');
    const workerUrl = process.env.WORKER_DATABASE_URL;
    const appUrl = process.env.DATABASE_APP_URL;
    const mailboxURL = process.env.MAILPIT_API_URL;
    if (!workerUrl || !appUrl || !mailboxURL) {
      throw new Error('WORKER_DATABASE_URL, DATABASE_APP_URL, and MAILPIT_API_URL are required for contractor invitation delivery');
    }
    const controller = new AbortController();
    const worker = runWorker(workerUrl, appUrl, handlers, controller.signal);
    let delivered = false;
    try {
      const searchURL = new URL('/api/v1/search', mailboxURL);
      searchURL.searchParams.set('query', `to:${this.destinationEmail}`);
      const deadline = Date.now() + 8_000;
      while (Date.now() < deadline) {
        const response = await fetch(searchURL);
        if (!response.ok) throw new Error(`Mailpit could not search for contractor invitation email (${response.status})`);
        const search = await response.json() as { messages?: readonly { ID?: string }[] };
        const messageId = search.messages?.find((message) => message.ID && message.ID !== previousMessageId)?.ID;
        if (messageId) {
          const messageResponse = await fetch(new URL(`/api/v1/message/${encodeURIComponent(messageId)}`, mailboxURL));
          if (!messageResponse.ok) throw new Error(`Mailpit could not read contractor invitation email (${messageResponse.status})`);
          const message = await messageResponse.json() as { HTML?: string; Text?: string };
          delivered = true;
          return { id: messageId, body: `${message.Text ?? ''}\n${message.HTML ?? ''}` };
        }
        await new Promise<void>((resolve) => setTimeout(resolve, 100));
      }
      return undefined;
    } finally {
      controller.abort();
      await worker;
      if (delivered) await this.assertInvitationTokenWasRemoved(invitationId);
    }
  }

  private async assertInvitationTokenWasRemoved(invitationId: string): Promise<void> {
    if (!this.database || !this.context) return;
    const payload = await withOrganization(this.database, this.context, async (_transaction, client) => {
      const result = await client.query<{ payload: unknown }>(
        'SELECT payload FROM platform.outbox WHERE organization_id=$1 AND aggregate_id=$2 AND event_type=$3',
        [this.context!.organizationId, invitationId, 'onboarding.contractor-invitation-issued.v1'],
      );
      return result.rows[0]?.payload;
    });
    if (typeof payload !== 'object' || payload === null || Object.hasOwn(payload, 'token')) {
      throw new Error('The delivered contractor invitation token must be removed from the outbox');
    }
  }

  private async removeInvitationMessages(): Promise<void> {
    const mailboxURL = process.env.MAILPIT_API_URL;
    if (!mailboxURL || !this.destinationEmail) return;
    const searchURL = new URL('/api/v1/search', mailboxURL);
    searchURL.searchParams.set('query', `to:${this.destinationEmail}`);
    const response = await fetch(searchURL, { method: 'DELETE' });
    if (!response.ok) throw new Error(`Mailpit could not clean up contractor invitation email (${response.status})`);
  }
}
