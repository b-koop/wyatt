import { err, ok, type ExecutionContext } from '@wyatt/kernel';

export const localReviewQuestions = {
  payroll: 'What local payroll and reporting obligations apply?',
  tax: 'What local tax obligations apply to the worker and entity?',
  social_security: 'What social-security coverage and contributions apply?',
  immigration: 'What work authorization or immigration requirements apply?',
  employment: 'What employment and worker-classification requirements apply?',
} as const;

export type LocalWorkReviewTopic = keyof typeof localReviewQuestions;
export type DesignateLocalWorkReviewOwnerInput = { country: string; topic: LocalWorkReviewTopic; reviewerPrincipalId: string };
export type CrossBorderWorkProposalInput = {
  workerReference: string;
  engagementModel: 'employee' | 'contractor';
  entityReference: string;
  originCountry: string;
  destinationCountry: string;
  workLocation: string;
  startsOn: string;
  endsOn: string;
};
export type LocalWorkReviewTask = DesignateLocalWorkReviewOwnerInput & { question: string };
export type CrossBorderWorkReview = {
  facts: CrossBorderWorkProposalInput;
  status: 'pending_local_review';
  tasks: readonly LocalWorkReviewTask[];
};

export interface CrossBorderWorkReviewRepository {
  designate(context: ExecutionContext, input: DesignateLocalWorkReviewOwnerInput): Promise<boolean>;
  record(context: ExecutionContext, input: CrossBorderWorkProposalInput): Promise<string | undefined>;
  find(context: ExecutionContext, proposalId: string, intakeAccess: boolean): Promise<Omit<CrossBorderWorkReview, 'status'> | undefined>;
}

const uuid = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
const countries = new Intl.DisplayNames(['en'], { type: 'region', fallback: 'none' });

function isCountry(value: unknown): value is string {
  return typeof value === 'string' && /^[A-Z]{2}$/.test(value) && value !== 'ZZ' && countries.of(value) !== undefined;
}
function isDate(value: unknown): value is string {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const time = new Date(value);
  return Number.isFinite(time.getTime()) && time.toISOString().slice(0, 10) === value;
}
function readText(value: unknown): string | undefined {
  return typeof value === 'string' && value.length <= 200 && !value.includes('\0') ? value.trim() || undefined : undefined;
}
function hasPermission(context: ExecutionContext, permission: string): boolean {
  return context.principal.kind === 'user' && context.principal.permissions.includes('workforce.cross_border_work.' + permission);
}

export async function designateLocalWorkReviewOwner(context: ExecutionContext, input: unknown, repository: CrossBorderWorkReviewRepository) {
  if (!hasPermission(context, 'designate')) return err({ code: 'forbidden' });
  if (!input || typeof input !== 'object') return err({ code: 'invalid_input' });
  const { country, topic, reviewerPrincipalId } = input as Record<string, unknown>;
  if (!isCountry(country) || typeof topic !== 'string' || !Object.hasOwn(localReviewQuestions, topic) ||
    typeof reviewerPrincipalId !== 'string' || !uuid.test(reviewerPrincipalId)) return err({ code: 'invalid_input' });
  return await repository.designate(context, { country, topic: topic as LocalWorkReviewTopic, reviewerPrincipalId: reviewerPrincipalId.toLowerCase() })
    ? ok(true as const) : err({ code: 'conflict' });
}

export async function recordCrossBorderWorkProposal(context: ExecutionContext, input: unknown, repository: CrossBorderWorkReviewRepository) {
  if (!hasPermission(context, 'intake')) return err({ code: 'forbidden' });
  if (!input || typeof input !== 'object') return err({ code: 'invalid_input' });
  const data = input as Record<string, unknown>;
  const workerReference = readText(data.workerReference);
  const entityReference = readText(data.entityReference);
  const workLocation = readText(data.workLocation);
  const { engagementModel, originCountry, destinationCountry, startsOn, endsOn } = data;
  if (!workerReference || !entityReference || !workLocation || (engagementModel !== 'employee' && engagementModel !== 'contractor') ||
    !isCountry(originCountry) || !isCountry(destinationCountry) || originCountry === destinationCountry ||
    !isDate(startsOn) || !isDate(endsOn) || endsOn < startsOn) return err({ code: 'invalid_input' });
  const id = await repository.record(context, {
    workerReference, engagementModel, entityReference, originCountry, destinationCountry, workLocation, startsOn, endsOn,
  });
  return id ? ok(id) : err({ code: 'conflict' });
}

export async function getCrossBorderWorkReview(context: ExecutionContext, input: unknown, repository: CrossBorderWorkReviewRepository) {
  const intakeAccess = hasPermission(context, 'intake');
  if (!intakeAccess && !hasPermission(context, 'review')) return err({ code: 'forbidden' });
  const id = input && typeof input === 'object' && 'proposalId' in input ? input.proposalId : undefined;
  if (typeof id !== 'string' || !uuid.test(id)) return err({ code: 'invalid_input' });
  const review = await repository.find(context, id, intakeAccess);
  return review ? ok({ ...review, status: 'pending_local_review' as const }) : err({ code: 'not_found' });
}
