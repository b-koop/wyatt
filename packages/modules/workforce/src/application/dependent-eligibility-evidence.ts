import { err, ok, type ExecutionContext, type Result } from '@wyatt/kernel';

export interface SubmitDependentEligibilityEvidenceInput {
  readonly electionId: string;
  readonly declaration: string;
}

export interface ReviewDependentEligibilityEvidenceInput {
  readonly evidenceId: string;
  readonly outcome: 'accepted' | 'needs_more_information';
  readonly reason: string;
}

export type DependentEligibilityEvidenceStatus = {
  readonly evidenceId: string;
  readonly electionId: string;
  readonly coverageStatus: 'unconfirmed';
} & (
  | { readonly status: 'pending' }
  | { readonly status: ReviewDependentEligibilityEvidenceInput['outcome']; readonly reviewReason: string }
);

export type DependentEligibilityEvidenceProgress = Pick<
  DependentEligibilityEvidenceStatus, 'evidenceId' | 'status'
>;

export interface DependentEligibilityEvidenceCandidate extends SubmitDependentEligibilityEvidenceInput {
  readonly evidenceId: string;
  readonly requirement: string;
}

export interface DependentEligibilityEvidenceRepository {
  submit(context: ExecutionContext, input: SubmitDependentEligibilityEvidenceInput): Promise<string | undefined>;
  findOwn(context: ExecutionContext, evidenceId: string): Promise<DependentEligibilityEvidenceStatus | undefined>;
  findProgress(context: ExecutionContext, evidenceId: string): Promise<DependentEligibilityEvidenceProgress | undefined>;
  findForReview(context: ExecutionContext, evidenceId: string): Promise<DependentEligibilityEvidenceCandidate | undefined>;
  review(context: ExecutionContext, input: ReviewDependentEligibilityEvidenceInput): Promise<boolean>;
}

const UUID = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
const REVIEW_PERMISSION = 'workforce.dependent_eligibility_evidence.review';

function readText(value: unknown): string | undefined {
  if (typeof value !== 'string' || !value.trim() || value.length > 2000 || value.includes('\0')) return undefined;
  return value.trim();
}

export async function submitDependentEligibilityEvidence(
  context: ExecutionContext,
  input: unknown,
  repository: DependentEligibilityEvidenceRepository,
): Promise<Result<DependentEligibilityEvidenceStatus>> {
  if (context.principal.kind !== 'user') return err({ code: 'forbidden' });
  if (!input || typeof input !== 'object') return err({ code: 'invalid_input' });
  const { electionId, declaration: value } = input as Record<string, unknown>;
  const declaration = readText(value);
  if (typeof electionId !== 'string' || !UUID.test(electionId) || !declaration) return err({ code: 'invalid_input' });
  const evidenceId = await repository.submit(context, { electionId, declaration });
  return evidenceId
    ? ok({ evidenceId, electionId, status: 'pending', coverageStatus: 'unconfirmed' })
    : err({ code: 'not_found' });
}

export async function getOwnDependentEligibilityEvidence(
  context: ExecutionContext,
  input: unknown,
  repository: DependentEligibilityEvidenceRepository,
): Promise<Result<DependentEligibilityEvidenceStatus>> {
  if (context.principal.kind !== 'user') return err({ code: 'forbidden' });
  const id = input && typeof input === 'object' && 'evidenceId' in input ? input.evidenceId : undefined;
  if (typeof id !== 'string' || !UUID.test(id)) return err({ code: 'invalid_input' });
  const record = await repository.findOwn(context, id);
  return record ? ok(record) : err({ code: 'not_found' });
}

export async function getDependentEligibilityEvidenceProgress(
  context: ExecutionContext,
  input: unknown,
  repository: DependentEligibilityEvidenceRepository,
): Promise<Result<DependentEligibilityEvidenceProgress>> {
  if (context.principal.kind !== 'user' || !context.principal.permissions.includes('workforce.dependent_eligibility_evidence.progress.read')) {
    return err({ code: 'forbidden' });
  }
  const id = input && typeof input === 'object' && 'evidenceId' in input ? input.evidenceId : undefined;
  if (typeof id !== 'string' || !UUID.test(id)) return err({ code: 'invalid_input' });
  const progress = await repository.findProgress(context, id);
  return progress ? ok(progress) : err({ code: 'not_found' });
}

export async function getDependentEligibilityEvidenceForReview(
  context: ExecutionContext,
  input: unknown,
  repository: DependentEligibilityEvidenceRepository,
): Promise<Result<DependentEligibilityEvidenceCandidate>> {
  if (context.principal.kind !== 'user' || !context.principal.permissions.includes(REVIEW_PERMISSION)) return err({ code: 'forbidden' });
  const id = input && typeof input === 'object' && 'evidenceId' in input ? input.evidenceId : undefined;
  if (typeof id !== 'string' || !UUID.test(id)) return err({ code: 'invalid_input' });
  const record = await repository.findForReview(context, id);
  return record ? ok(record) : err({ code: 'not_found' });
}

export async function reviewDependentEligibilityEvidence(
  context: ExecutionContext,
  input: unknown,
  repository: DependentEligibilityEvidenceRepository,
): Promise<Result<true>> {
  if (context.principal.kind !== 'user' || !context.principal.permissions.includes(REVIEW_PERMISSION)) return err({ code: 'forbidden' });
  if (!input || typeof input !== 'object') return err({ code: 'invalid_input' });
  const { evidenceId, outcome, reason: value } = input as Record<string, unknown>;
  const reason = readText(value);
  if (typeof evidenceId !== 'string' || !UUID.test(evidenceId) || !reason
    || (outcome !== 'accepted' && outcome !== 'needs_more_information')) return err({ code: 'invalid_input' });
  const reviewed = await repository.review(context, { evidenceId, outcome, reason });
  return reviewed ? ok(true) : err({ code: 'conflict' });
}
