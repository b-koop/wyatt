import { err, ok, type ExecutionContext } from '@wyatt/kernel';
import { fields, isCalendarDate, permitted, readId, readMessage } from './validation.ts';

export type ApproveOfferingRevisionInput = {
  offerId: string;
  revisionReference: string;
  description: string;
  effectiveDate: string;
};

type DescriptionVersion = { revisionReference: string | null; description: string; effectiveDate: string };

export type OfferingDescriptionVersions = {
  offerId: string;
  product: string;
  versions: (DescriptionVersion & { status: 'current' | 'superseded' | 'scheduled' })[];
};

export interface OfferingDescriptionsRepository {
  approve(context: ExecutionContext, input: ApproveOfferingRevisionInput): Promise<'approved' | 'not_found' | 'conflict' | 'invalid_input'>;
  publish(context: ExecutionContext, revisionReference: string): Promise<boolean>;
  read(context: ExecutionContext, offerId: string): Promise<{ product: string; versions: DescriptionVersion[] } | undefined>;
}

export async function approveOfferingRevision(context: ExecutionContext, input: unknown, repository: OfferingDescriptionsRepository) {
  if (!permitted(context, 'commerce.offer.revision.approve')) return err({ code: 'forbidden' });
  const data = fields(input);
  const offerId = readId(data.offerId);
  const revisionReference = readId(data.revisionReference);
  const description = readMessage(data.description, 4000);
  const { effectiveDate } = data;
  if (!offerId || !revisionReference || !description || !isCalendarDate(effectiveDate)) return err({ code: 'invalid_input' });

  const result = await repository.approve(context, { offerId, revisionReference, description, effectiveDate });
  return result === 'approved' ? ok(true as const) : err({ code: result });
}

export async function publishApprovedOfferingRevision(context: ExecutionContext, input: unknown, repository: OfferingDescriptionsRepository) {
  if (!permitted(context, 'commerce.offer.revision.publish')) return err({ code: 'forbidden' });
  const revisionReference = readId(fields(input).revisionReference);
  if (!revisionReference) return err({ code: 'invalid_input' });

  return await repository.publish(context, revisionReference)
    ? ok(true as const) : err({ code: 'not_found' });
}

export async function getOfferingDescriptionVersions(context: ExecutionContext, input: unknown, repository: OfferingDescriptionsRepository) {
  if (!permitted(context, 'commerce.offer.revision.read')) return err({ code: 'forbidden' });
  const offerId = readId(fields(input).offerId);
  if (!offerId) return err({ code: 'invalid_input' });

  const offering = await repository.read(context, offerId);
  if (!offering) return err({ code: 'not_found' });
  const today = context.now.toISOString().slice(0, 10);
  const current = offering.versions.findIndex(({ effectiveDate }) => effectiveDate <= today);
  return ok<OfferingDescriptionVersions>({
    offerId, product: offering.product,
    versions: offering.versions.map((version, index) => ({
      ...version,
      status: version.effectiveDate > today ? 'scheduled' : index === current ? 'current' : 'superseded',
    })),
  });
}
