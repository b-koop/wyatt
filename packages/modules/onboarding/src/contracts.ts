import type { OrganizationId, PrincipalId } from '@wyatt/kernel';

export interface StartContractorOnboardingInput {
  readonly workState: string;
  readonly startDate: string;
}

export interface ContractorOnboardingRecord {
  readonly id: string;
  readonly organizationId: OrganizationId;
  readonly contractorPrincipalId: PrincipalId;
  readonly workState: string;
  readonly startDate: string;
  readonly status: 'pending';
}

export interface ContractorOnboardingTask {
  readonly name: string;
  readonly purpose: string;
  readonly responsibleOwner: string;
  readonly initialStatus: string;
}

export interface ContractorOnboarding extends ContractorOnboardingRecord {
  readonly tasks: readonly ContractorOnboardingTask[];
}

export type OwnContractorOnboardingSummary = Pick<ContractorOnboardingRecord, 'id' | 'workState' | 'startDate' | 'status'>;


export const RECORD_EMPLOYEE_I9_REVIEW_PERMISSION = 'onboarding.employee_i9_review.record';
export const READ_EMPLOYEE_I9_REVIEW_PERMISSION = 'onboarding.employee_i9_review.read';

export interface RecordEmployeeI9ReviewInput {
  readonly employeeProfileId: string;
  readonly formI9Applies: boolean | null;
  readonly firstWorkDate: string | null;
  readonly expectedLastWorkDate: string | null;
  readonly section2Status: 'pending' | 'complete' | 'unknown';
  readonly section2CompletedAt: string | null;
}

export interface GetEmployeeI9ReviewInput {
  readonly employeeProfileId: string;
}

export type EmployeeI9ReviewStatus =
  | { readonly status: 'not_applicable'; readonly employeeProfileId: string }
  | { readonly status: 'complete'; readonly employeeProfileId: string; readonly completedAt: string }
  | { readonly status: 'pending'; readonly employeeProfileId: string; readonly section2Deadline: string }
  | { readonly status: 'unresolved'; readonly employeeProfileId: string; readonly missing: readonly string[] };

export interface RecordEmployeeI9ReviewOutput {
  readonly employeeProfileId: string;
}
export interface RecordContractingBusinessIdentityInput {
  readonly legalName: string;
  readonly businessAddress: string;
}

export interface ContractingBusinessIdentity {
  readonly legalName: string;
  readonly businessAddress: string;
}

export interface IssueContractorInvitationInput {
  readonly contractorName: string;
  readonly destinationEmail: string;
}

export interface ContractorInvitation {
  readonly id: string;
  readonly contractorName: string;
  readonly destinationEmail: string;
  readonly expiresAt: Date;
  readonly status: 'pending';
}

export interface ContractorInvitationIssuedEvent {
  readonly id: string;
  readonly aggregateId: string;
  readonly type: 'onboarding.contractor-invitation-issued.v1';
  readonly occurredAt: Date;
  readonly payload: {
    readonly invitationId: string;
    readonly token: string;
    readonly contractorName: string;
    readonly destinationEmail: string;
    readonly businessName: string;
    readonly expiresAt: string;
  };
}

export interface ContractorInvitationRedemption {
  readonly invitationId: string;
  readonly organizationId: OrganizationId;
  readonly contractorName: string;
}

export interface ContractorInvitationRedeemedEvent {
  readonly id: string;
  readonly aggregateId: string;
  readonly type: 'onboarding.contractor-invitation-redeemed.v1';
  readonly occurredAt: Date;
  readonly payload: {
    readonly invitationId: string;
    readonly principalId: PrincipalId;
  };
}
