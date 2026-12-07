import type { OrganizationId, PrincipalId } from '@wyatt/kernel';

export interface AccommodationAssignmentInput {
  readonly vacancyId: string;
  readonly applicationId: string;
  readonly candidatePrincipalId: string;
  readonly coordinatorPrincipalId: string;
}

export interface AccommodationAssignment extends AccommodationAssignmentInput {
  readonly organizationId: OrganizationId;
  readonly assignedByPrincipalId: PrincipalId;
  readonly assignedAt: Date;
}

export interface AccommodationRequestInput {
  readonly vacancyId: string;
  readonly applicationId: string;
  readonly requestedAdjustment: string;
  readonly selectionLogistics: string;
}

export interface AccommodationRequest extends AccommodationRequestInput {
  readonly id: string;
  readonly organizationId: OrganizationId;
  readonly requesterPrincipalId?: PrincipalId;
  readonly coordinatorPrincipalId: PrincipalId;
  readonly receivedAt: Date;
}
 
export interface AccommodationResponse {
  readonly requestId: string;
  readonly message: string;
  readonly coordinatorPrincipalId: PrincipalId;
  readonly respondedAt: Date;
}

export interface AccommodationRepository {
  hasVacancy(organizationId: OrganizationId, vacancyId: string): Promise<boolean>;
  assignCoordinator(
    organizationId: OrganizationId,
    assignedByPrincipalId: PrincipalId,
    input: AccommodationAssignmentInput,
    assignedAt: Date,
  ): Promise<AccommodationAssignment>;
  getAssignmentForCandidate(
    organizationId: OrganizationId,
    applicationId: string,
    candidatePrincipalId: PrincipalId,
  ): Promise<AccommodationAssignment | undefined>;
  submitRequest(
    organizationId: OrganizationId,
    requesterPrincipalId: PrincipalId,
    assignment: AccommodationAssignment,
    input: AccommodationRequestInput,
    receivedAt: Date,
  ): Promise<AccommodationRequest>;
  getRequest(organizationId: OrganizationId, requestId: string): Promise<AccommodationRequest | undefined>;
  respondToRequest(
    organizationId: OrganizationId,
    requestId: string,
    coordinatorPrincipalId: PrincipalId,
    message: string,
    respondedAt: Date,
  ): Promise<AccommodationResponse | undefined>;
  getResponseForCandidate(
    organizationId: OrganizationId,
    requestId: string,
    requesterPrincipalId: PrincipalId,
  ): Promise<AccommodationResponse | undefined>;
}

