import type { OrganizationId } from '@wyatt/kernel';
import type { Requisition } from '../contracts.js';

export interface PublicationInput {
  readonly requisitionId: string;
  readonly essentialCriteria: readonly string[];
  readonly applicationSteps: readonly string[];
  readonly applicationRoute: string;
  readonly accessNeedsContact: string;
  readonly closesAt?: Date;
}

export interface PublishedVacancy {
  readonly id: string;
  readonly requisitionId: string;
  readonly roleTitle: string;
  readonly location: string;
  readonly essentialCriteria: readonly string[];
  readonly applicationSteps: readonly string[];
  readonly applicationRoute: string;
  readonly accessNeedsContact: string;
  readonly publishedAt: Date;
  readonly closesAt?: Date;
}

export interface VacancyRepository {
  getRequisition(organizationId: OrganizationId, requisitionId: string): Promise<Requisition | undefined>;
  publish(organizationId: OrganizationId, input: PublicationInput, publishedAt: Date): Promise<PublishedVacancy | undefined>;
  getPublished(organizationId: OrganizationId, vacancyId: string): Promise<PublishedVacancy | undefined>;
}
