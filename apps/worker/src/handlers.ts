import type { WorkHandler } from './main.js';
import { sendContractorInvitationEmail } from './contractor-invitation-email.js';
import { sendRecruitingOfferEmail } from './recruiting-offer-email.js';
import { recordInvitationMembership } from './contractor-invitation-redemption.js';

export const handlers: Readonly<Record<string, WorkHandler>> = {
  'onboarding.contractor-invitation-issued.v1': sendContractorInvitationEmail,
  'recruiting.offer-sent.v1': sendRecruitingOfferEmail,
  'onboarding.contractor-invitation-redeemed.v1': recordInvitationMembership,
};
