import nodemailer from 'nodemailer';
import type { ClaimedWork, DatabaseTransaction, OrganizationClient } from '@wyatt/db';
import type { ExecutionContext } from '@wyatt/kernel';
import type { ContractorInvitationIssuedEvent } from '@wyatt/onboarding';
import { workspaceHost } from '@wyatt/organization/contracts';

const invitationEventType = 'onboarding.contractor-invitation-issued.v1';
type EmailTransport = ReturnType<typeof nodemailer.createTransport>;
let transport: EmailTransport | undefined;
let transportURL: string | undefined;

export async function sendContractorInvitationEmail(
  work: ClaimedWork,
  _context: ExecutionContext,
  _transaction: DatabaseTransaction,
  client: OrganizationClient,
): Promise<void> {
  if (work.kind !== 'outbox' || work.name !== invitationEventType) throw new Error('Unexpected work for contractor invitation email handler');
  const payload = parsePayload(work.payload);
  const organizationBaseDomain = requiredEnvironment('WYATT_ORGANIZATION_BASE_DOMAIN');
  const host = workspaceHost(work.organizationId as ExecutionContext['organizationId'], organizationBaseDomain);
  const applicationURL = new URL(requiredEnvironment('BETTER_AUTH_URL'));
  if (
    (applicationURL.protocol !== 'https:' && applicationURL.protocol !== 'http:')
    || (process.env.NODE_ENV === 'production' && applicationURL.protocol !== 'https:')
  ) {
    throw new TypeError('BETTER_AUTH_URL must use https:// in production and http:// or https:// otherwise');
  }
  const invitationURL = new URL('/api/contractor-invitation/continue', applicationURL);
  invitationURL.hostname = host;
  invitationURL.searchParams.set('invitation', payload.token);
  const expiresOn = new Intl.DateTimeFormat('en-US', { dateStyle: 'long', timeZone: 'UTC' }).format(new Date(payload.expiresAt));
  const from = requiredEnvironment('WYATT_EMAIL_FROM');
  const smtpURL = requiredEnvironment('WYATT_EMAIL_SMTP_URL');

  await getTransport(smtpURL).sendMail({
    from,
    to: payload.destinationEmail,
    subject: 'Your contractor onboarding invitation',
    text: `Hello ${payload.contractorName},\n\n${payload.businessName} invited you to begin contractor onboarding.\n\nContinue here: ${invitationURL.toString()}\n\nThis invitation expires ${expiresOn} (UTC).\n`,
  });

  const scrubbed = await client.query(
    "UPDATE platform.outbox SET payload = payload - 'token' WHERE organization_id = $1 AND id = $2",
    [work.organizationId, work.id],
  );
  if (scrubbed.rowCount !== 1) throw new Error('Delivered contractor invitation event could not be scrubbed');
}

function parsePayload(value: unknown): ContractorInvitationIssuedEvent['payload'] {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) throw new Error('Contractor invitation event payload must be an object');
  const payload = value as Record<string, unknown>;
  if (
    typeof payload.invitationId !== 'string' ||
    typeof payload.token !== 'string' ||
    !/^[A-Za-z0-9_-]{40,}$/.test(payload.token) ||
    typeof payload.contractorName !== 'string' ||
    typeof payload.destinationEmail !== 'string' ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(payload.destinationEmail) ||
    typeof payload.businessName !== 'string' ||
    typeof payload.expiresAt !== 'string' ||
    !Number.isFinite(Date.parse(payload.expiresAt))
  ) {
    throw new Error('Contractor invitation event payload is invalid');
  }
  return payload as ContractorInvitationIssuedEvent['payload'];
}

function getTransport(smtpURL: string): EmailTransport {
  if (transport && transportURL === smtpURL) return transport;
  const parsed = new URL(smtpURL);
  if (parsed.protocol !== 'smtp:' && parsed.protocol !== 'smtps:') {
    throw new TypeError('WYATT_EMAIL_SMTP_URL must use smtp:// or smtps://');
  }
  transport = nodemailer.createTransport(smtpURL);
  transportURL = smtpURL;
  return transport;
}

function requiredEnvironment(name: string): string {
  const value = process.env[name];
  if (!value?.trim()) throw new Error(`${name} is required for contractor invitation email delivery`);
  return value;
}
