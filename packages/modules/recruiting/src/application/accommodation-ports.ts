import type { OrganizationId, PrincipalId } from '@wyatt/kernel';

export interface AccommodationRequestInput {
  readonly vacancyId: string;
  readonly applicationId: string;
  readonly requestedAdjustment: string;
  readonly selectionLogistics: string;
}

export interface AccommodationRequest extends AccommodationRequestInput {
  readonly id: string;
  readonly organizationId: OrganizationId;
  readonly coordinatorPrincipalId: PrincipalId;
  readonly receivedAt: Date;
}

export interface AccommodationRepository {
  hasVacancy(organizationId: OrganizationId, vacancyId: string): Promise<boolean>;
  submitRequest(
    organizationId: OrganizationId,
    coordinatorPrincipalId: PrincipalId,
    input: AccommodationRequestInput,
    receivedAt: Date,
  ): Promise<AccommodationRequest>;
  getRequest(organizationId: OrganizationId, requestId: string): Promise<AccommodationRequest | undefined>;
}

