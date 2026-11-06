import nodemailer from 'nodemailer';
import type { ClaimedWork, DatabaseTransaction, OrganizationClient } from '@wyatt/db';
import type { ExecutionContext } from '@wyatt/kernel';
import { workspaceHost } from '@wyatt/organization/contracts';

const offerEventType = 'recruiting.offer-sent.v1';
type EmailTransport = ReturnType<typeof nodemailer.createTransport>;
let transport: EmailTransport | undefined;
let transportURL: string | undefined;

export async function sendRecruitingOfferEmail(
  work: ClaimedWork,
  _context: ExecutionContext,
  _transaction: DatabaseTransaction,
  client: OrganizationClient,
): Promise<void> {
  if (work.kind !== 'outbox' || work.name !== offerEventType) throw new Error('Unexpected work for recruiting offer email handler');
  const payload = parsePayload(work.payload);
  const host = workspaceHost(work.organizationId as ExecutionContext['organizationId'], requiredEnvironment('WYATT_ORGANIZATION_BASE_DOMAIN'));
  const applicationURL = new URL(requiredEnvironment('WYATT_WEB_URL'));
  if ((applicationURL.protocol !== 'https:' && applicationURL.protocol !== 'http:') || (process.env.NODE_ENV === 'production' && applicationURL.protocol !== 'https:')) {
    throw new TypeError('WYATT_WEB_URL must use https:// in production and http:// or https:// otherwise');
  }
  const candidateURL = new URL('/candidate-offer', applicationURL);
  candidateURL.hostname = host;
  candidateURL.searchParams.set('offer', payload.offerId);
  candidateURL.searchParams.set('token', payload.token);
  const respondBy = new Intl.DateTimeFormat('en-US', { dateStyle: 'long', timeStyle: 'short', timeZone: 'UTC' }).format(new Date(payload.respondBy));
  const from = requiredEnvironment('WYATT_EMAIL_FROM');
  const smtpURL = requiredEnvironment('WYATT_EMAIL_SMTP_URL');

  await getTransport(smtpURL).sendMail({
    from,
    to: payload.destinationEmail,
    subject: 'Your candidate offer is ready',
    text: `Please review and respond to your offer by ${respondBy} (UTC).\n\nReview your offer securely here: ${candidateURL.toString()}\n`,
  });

  const scrubbed = await client.query(
    "UPDATE platform.outbox SET payload = payload - 'token' - 'destinationEmail' WHERE organization_id = $1 AND id = $2",
    [work.organizationId, work.id],
  );
  if (scrubbed.rowCount !== 1) throw new Error('Delivered recruiting offer event could not be scrubbed');
}

function parsePayload(value: unknown): { offerId: string; token: string; destinationEmail: string; respondBy: string } {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) throw new Error('Recruiting offer event payload must be an object');
  const payload = value as Record<string, unknown>;
  if (
    typeof payload.offerId !== 'string' || !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(payload.offerId) ||
    typeof payload.token !== 'string' || !/^[A-Za-z0-9_-]{40,}$/.test(payload.token) ||
    typeof payload.destinationEmail !== 'string' || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(payload.destinationEmail) ||
    typeof payload.respondBy !== 'string' || !Number.isFinite(Date.parse(payload.respondBy)) || !/^\d{4}-\d{2}-\d{2}T/.test(payload.respondBy)
  ) {
    throw new Error('Recruiting offer event payload is invalid');
  }
  return payload as { offerId: string; token: string; destinationEmail: string; respondBy: string };
}

function getTransport(smtpURL: string): EmailTransport {
  if (transport && transportURL === smtpURL) return transport;
  const parsed = new URL(smtpURL);
  if (parsed.protocol !== 'smtp:' && parsed.protocol !== 'smtps:') throw new TypeError('WYATT_EMAIL_SMTP_URL must use smtp:// or smtps://');
  transport = nodemailer.createTransport(smtpURL);
  transportURL = smtpURL;
  return transport;
}

function requiredEnvironment(name: string): string {
  const value = process.env[name];
  if (!value?.trim()) throw new Error(`${name} is required for recruiting offer email delivery`);
  return value;
}
