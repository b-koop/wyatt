import { err, ok, type ExecutionContext, type Result } from '@wyatt/kernel';

export interface EmployeeAgreementTermCorrection {
  readonly term: string;
  readonly draftValue: string;
  readonly proposedValue: string;
}

export type ProposeEmployeeAgreementCorrectionInput = {
  readonly agreementId: string;
  readonly affectedTerms: readonly EmployeeAgreementTermCorrection[];
};

export type EmployeeAgreementCorrection = ProposeEmployeeAgreementCorrectionInput & {
  readonly correctionId: string;
  readonly approvalRequirement: 'unknown';
  readonly signatureRequirement: 'unknown';
  readonly effectiveTiming: 'unknown';
};

type RecordedCorrection = Pick<EmployeeAgreementCorrection, 'agreementId' | 'affectedTerms' | 'correctionId'>;

export interface EmployeeAgreementCorrectionRepository {
  propose(context: ExecutionContext, input: ProposeEmployeeAgreementCorrectionInput): Promise<string | undefined>;
  find(context: ExecutionContext, correctionId: string): Promise<RecordedCorrection | undefined>;
}

const UUID = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

function readText(value: unknown, maxLength: number): string | undefined {
  if (typeof value !== 'string' || value.length > maxLength || value.includes('\0')) return undefined;
  return value.trim() || undefined;
}

function readAffectedTerms(input: unknown): readonly EmployeeAgreementTermCorrection[] | undefined {
  if (!Array.isArray(input) || input.length < 1 || input.length > 25) return undefined;
  const terms = new Map<string, EmployeeAgreementTermCorrection>();
  for (const item of input) {
    if (!item || typeof item !== 'object') return undefined;
    const term = readText(item.term, 120);
    const draftValue = readText(item.draftValue, 2000);
    const proposedValue = readText(item.proposedValue, 2000);
    if (!term || !draftValue || !proposedValue || draftValue === proposedValue || terms.has(term.toLowerCase())) {
      return undefined;
    }
    terms.set(term.toLowerCase(), { term, draftValue, proposedValue });
  }
  return [...terms.values()];
}

export async function proposeEmployeeAgreementCorrection(
  context: ExecutionContext,
  input: unknown,
  repository: EmployeeAgreementCorrectionRepository,
): Promise<Result<string>> {
  if (context.principal.kind !== 'user' || !context.principal.permissions.includes('workforce.employee_agreement_correction.propose')) {
    return err({ code: 'forbidden' });
  }
  if (!input || typeof input !== 'object') return err({ code: 'invalid_input' });
  const { agreementId, affectedTerms: value } = input as Record<string, unknown>;
  if (typeof agreementId !== 'string' || !UUID.test(agreementId)) return err({ code: 'invalid_input' });
  const affectedTerms = readAffectedTerms(value);
  if (!affectedTerms) return err({ code: 'invalid_input' });
  const correctionId = await repository.propose(context, { agreementId, affectedTerms });
  return correctionId ? ok(correctionId) : err({ code: 'not_found' });
}

export async function getEmployeeAgreementCorrection(
  context: ExecutionContext,
  input: unknown,
  repository: EmployeeAgreementCorrectionRepository,
): Promise<Result<EmployeeAgreementCorrection>> {
  if (context.principal.kind !== 'user' || !context.principal.permissions.includes('workforce.employee_agreement_correction.read')) {
    return err({ code: 'forbidden' });
  }
  const id = input && typeof input === 'object' && 'correctionId' in input ? input.correctionId : undefined;
  if (typeof id !== 'string' || !UUID.test(id)) return err({ code: 'invalid_input' });
  const correction = await repository.find(context, id);
  return correction ? ok({
    ...correction, approvalRequirement: 'unknown', signatureRequirement: 'unknown', effectiveTiming: 'unknown',
  }) : err({ code: 'not_found' });
}
