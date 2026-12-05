import { err, ok, type ExecutionContext, type Result } from '@wyatt/kernel';

export type SignEmployeeAgreementInput = {
  readonly agreementId: string;
  readonly signatureName: string;
  readonly intentToSign: true;
};

export type EmployeeAgreementSignature = {
  readonly agreementId: string;
  readonly signerPrincipalId: string;
  readonly signatureName: string;
  readonly signedAt: Date;
  readonly status: 'signed';
  readonly legalEffect: 'requires_assessment';
  readonly effectiveDate: 'unknown';
};

type RecordedSignature = Omit<EmployeeAgreementSignature, 'status' | 'legalEffect' | 'effectiveDate'>;

export interface EmployeeAgreementSignatureRepository {
  sign(context: ExecutionContext, input: SignEmployeeAgreementInput): Promise<RecordedSignature | undefined>;
  findOwn(context: ExecutionContext, agreementId: string): Promise<RecordedSignature | undefined>;
}

const UUID = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

function asSignature(record: RecordedSignature): EmployeeAgreementSignature {
  return { ...record, status: 'signed', legalEffect: 'requires_assessment', effectiveDate: 'unknown' };
}

export async function signEmployeeAgreement(
  context: ExecutionContext,
  input: unknown,
  repository: EmployeeAgreementSignatureRepository,
): Promise<Result<EmployeeAgreementSignature>> {
  if (context.principal.kind !== 'user') return err({ code: 'forbidden' });
  if (!input || typeof input !== 'object') return err({ code: 'invalid_input' });
  const { agreementId, signatureName, intentToSign } = input as Record<string, unknown>;
  if (typeof agreementId !== 'string' || !UUID.test(agreementId) || intentToSign !== true
    || typeof signatureName !== 'string' || !signatureName.trim() || signatureName.length > 200 || signatureName.includes('\0')) {
    return err({ code: 'invalid_input' });
  }
  const normalizedName = signatureName.trim();
  const signed = await repository.sign(context, { agreementId, signatureName: normalizedName, intentToSign });
  if (signed) return ok(asSignature(signed));

  const existing = await repository.findOwn(context, agreementId);
  if (!existing) return err({ code: 'not_found' });
  return existing.signatureName === normalizedName ? ok(asSignature(existing)) : err({ code: 'conflict' });
}

export async function getOwnEmployeeAgreementSignature(
  context: ExecutionContext,
  input: unknown,
  repository: EmployeeAgreementSignatureRepository,
): Promise<Result<EmployeeAgreementSignature>> {
  if (context.principal.kind !== 'user') return err({ code: 'forbidden' });
  const id = input && typeof input === 'object' && 'agreementId' in input ? input.agreementId : undefined;
  if (typeof id !== 'string' || !UUID.test(id)) return err({ code: 'invalid_input' });
  const signature = await repository.findOwn(context, id);
  return signature ? ok(asSignature(signature)) : err({ code: 'not_found' });
}
