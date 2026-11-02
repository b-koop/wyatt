import type { WorkHandler } from './main.js';
import { sendContractorInvitationEmail } from './contractor-invitation-email.js';
import { recordInvitationMembership } from './contractor-invitation-redemption.js';

export const handlers: Readonly<Record<string, WorkHandler>> = {
  'onboarding.contractor-invitation-issued.v1': sendContractorInvitationEmail,
  'onboarding.contractor-invitation-redeemed.v1': recordInvitationMembership,
};
