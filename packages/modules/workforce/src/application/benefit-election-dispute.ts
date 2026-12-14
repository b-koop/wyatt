import { err, ok, type ExecutionContext, type Result } from '@wyatt/kernel';

export interface SubmitBenefitElectionDisputeInput {
  readonly electionId: string;
  readonly explanation: string;
}

type DisputeDecision =
  | { readonly outcome: 'corrected'; readonly correctedOptionCode: string }
  | { readonly outcome: 'upheld'; readonly nextReviewPath: string };

export type DecideBenefitElectionDisputeInput = DisputeDecision & {
  readonly electionId: string;
  readonly reason: string;
};

export interface BenefitElectionDispute extends SubmitBenefitElectionDisputeInput {
  readonly original: {
    readonly optionCode: string;
    readonly effectiveOn: string;
    readonly submittedAt: Date;
  };
  readonly planDocumentReference: string;
  readonly decision?: DisputeDecision & { readonly reason: string; readonly decidedAt: Date };
}

export interface BenefitElectionDisputeRepository {
  submit(context: ExecutionContext, input: SubmitBenefitElectionDisputeInput): Promise<boolean>;
  decide(context: ExecutionContext, input: DecideBenefitElectionDisputeInput): Promise<boolean>;
  find(context: ExecutionContext, electionId: string, reviewer: boolean): Promise<BenefitElectionDispute | undefined>;
}

const UUID = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
const REVIEW_PERMISSION = 'workforce.employee_enrollment.dispute.review';

function readElectionId(input: unknown): string | undefined {
  const id = input && typeof input === 'object' && 'electionId' in input ? input.electionId : undefined;
  return typeof id === 'string' && UUID.test(id) ? id : undefined;
}

function readText(value: unknown): string | undefined {
  if (typeof value !== 'string' || !value.trim() || value.length > 2000 || value.includes('\0')) return undefined;
  return value.trim();
}

export async function submitBenefitElectionDispute(
  context: ExecutionContext,
  input: unknown,
  repository: BenefitElectionDisputeRepository,
): Promise<Result<true>> {
  if (context.principal.kind !== 'user') return err({ code: 'forbidden' });
  const electionId = readElectionId(input);
  if (!electionId) return err({ code: 'invalid_input' });
  const explanation = readText((input as Record<string, unknown>).explanation);
  if (!explanation) return err({ code: 'invalid_input' });
  return await repository.submit(context, { electionId, explanation }) ? ok(true) : err({ code: 'conflict' });
}

export async function decideBenefitElectionDispute(
  context: ExecutionContext,
  input: unknown,
  repository: BenefitElectionDisputeRepository,
): Promise<Result<true>> {
  if (context.principal.kind !== 'user' || !context.principal.permissions.includes(REVIEW_PERMISSION)) {
    return err({ code: 'forbidden' });
  }
  const electionId = readElectionId(input);
  if (!electionId) return err({ code: 'invalid_input' });
  const { outcome, reason: value, correctedOptionCode: code, nextReviewPath: path } = input as Record<string, unknown>;
  const reason = readText(value);
  if (!reason) return err({ code: 'invalid_input' });

  const correctedOptionCode = readText(code);
  const nextReviewPath = readText(path);
  if (outcome === 'corrected' && correctedOptionCode) {
    const decided = await repository.decide(context, { electionId, outcome, reason, correctedOptionCode });
    return decided ? ok(true) : err({ code: 'conflict' });
  }
  if (outcome === 'upheld' && nextReviewPath) {
    const decided = await repository.decide(context, { electionId, outcome, reason, nextReviewPath });
    return decided ? ok(true) : err({ code: 'conflict' });
  }
  return err({ code: 'invalid_input' });
}

export async function getBenefitElectionDispute(
  context: ExecutionContext,
  input: unknown,
  repository: BenefitElectionDisputeRepository,
): Promise<Result<BenefitElectionDispute>> {
  if (context.principal.kind !== 'user') return err({ code: 'forbidden' });
  const electionId = readElectionId(input);
  if (!electionId) return err({ code: 'invalid_input' });
  const record = await repository.find(context, electionId, context.principal.permissions.includes(REVIEW_PERMISSION));
  return record ? ok(record) : err({ code: 'not_found' });
}
