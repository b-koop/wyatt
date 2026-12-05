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

export type EmployeeAgreementDecline = {
  readonly agreementId: string;
  readonly signerPrincipalId: string;
  readonly declinedAt: Date;
  readonly status: 'declined';
  readonly employerNextAction: 'unknown';
  readonly offerConsequences: 'unknown';
};

export type ReportEmployeeAgreementSignatureFailureInput = {
  readonly agreementId: string;
  readonly attemptId: string;
  readonly failureCode: 'technical_failure' | 'timed_out' | 'unknown';
};

export type EmployeeAgreementSignatureFailure = ReportEmployeeAgreementSignatureFailureInput & {
  readonly reportedAt: Date;
  readonly attemptStatus: 'failed';
  readonly retryAvailability: 'unknown';
  readonly alternateSigningRoute: 'unknown';
};

type RecordedFailure = Pick<EmployeeAgreementSignatureFailure, 'agreementId' | 'attemptId' | 'failureCode' | 'reportedAt'>;

type RecordedResponse = {
  readonly agreementId: string;
  readonly signerPrincipalId: string;
  readonly signatureName: string | null;
  readonly respondedAt: Date;
};

export interface EmployeeAgreementSignatureRepository {
  reportFailure(context: ExecutionContext, input: ReportEmployeeAgreementSignatureFailureInput): Promise<RecordedFailure | undefined>;
  findOwnFailure(context: ExecutionContext, agreementId: string, attemptId: string): Promise<RecordedFailure | undefined>;
  recordResponse(context: ExecutionContext, agreementId: string, signatureName: string | null): Promise<RecordedResponse | undefined>;
  findOwn(context: ExecutionContext, agreementId: string): Promise<RecordedResponse | undefined>;
}

const UUID = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

function asSignature(record: RecordedResponse, signatureName: string): EmployeeAgreementSignature {
  return {
    agreementId: record.agreementId, signerPrincipalId: record.signerPrincipalId,
    signatureName, signedAt: record.respondedAt, status: 'signed', legalEffect: 'requires_assessment', effectiveDate: 'unknown',
  };
}

function asDecline(record: RecordedResponse): EmployeeAgreementDecline {
  return {
    agreementId: record.agreementId, signerPrincipalId: record.signerPrincipalId,
    declinedAt: record.respondedAt, status: 'declined', employerNextAction: 'unknown', offerConsequences: 'unknown',
  };
}

function readAgreementId(input: unknown): string | undefined {
  const id = input && typeof input === 'object' && 'agreementId' in input ? input.agreementId : undefined;
  return typeof id === 'string' && UUID.test(id) ? id : undefined;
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
  const response = await repository.recordResponse(context, agreementId, normalizedName)
    ?? await repository.findOwn(context, agreementId);
  if (!response) return err({ code: 'not_found' });
  return response.signatureName === normalizedName ? ok(asSignature(response, normalizedName)) : err({ code: 'conflict' });
}

export async function getOwnEmployeeAgreementSignature(
  context: ExecutionContext,
  input: unknown,
  repository: EmployeeAgreementSignatureRepository,
): Promise<Result<EmployeeAgreementSignature>> {
  if (context.principal.kind !== 'user') return err({ code: 'forbidden' });
  const id = readAgreementId(input);
  if (!id) return err({ code: 'invalid_input' });
  const response = await repository.findOwn(context, id);
  return response && response.signatureName !== null
    ? ok(asSignature(response, response.signatureName)) : err({ code: 'not_found' });
}

export async function declineEmployeeAgreement(
  context: ExecutionContext,
  input: unknown,
  repository: EmployeeAgreementSignatureRepository,
): Promise<Result<EmployeeAgreementDecline>> {
  if (context.principal.kind !== 'user') return err({ code: 'forbidden' });
  const id = readAgreementId(input);
  if (!id) return err({ code: 'invalid_input' });
  const response = await repository.recordResponse(context, id, null) ?? await repository.findOwn(context, id);
  if (!response) return err({ code: 'not_found' });
  return response.signatureName === null ? ok(asDecline(response)) : err({ code: 'conflict' });
}

export async function getOwnEmployeeAgreementDecline(
  context: ExecutionContext,
  input: unknown,
  repository: EmployeeAgreementSignatureRepository,
): Promise<Result<EmployeeAgreementDecline>> {
  if (context.principal.kind !== 'user') return err({ code: 'forbidden' });
  const id = readAgreementId(input);
  if (!id) return err({ code: 'invalid_input' });
  const response = await repository.findOwn(context, id);
  return response?.signatureName === null ? ok(asDecline(response)) : err({ code: 'not_found' });
}

function readAttemptId(input: unknown): string | undefined {
  const id = input && typeof input === 'object' && 'attemptId' in input ? input.attemptId : undefined;
  return typeof id === 'string' && UUID.test(id) ? id : undefined;
}

function asFailure(record: RecordedFailure): EmployeeAgreementSignatureFailure {
  return { ...record, attemptStatus: 'failed', retryAvailability: 'unknown', alternateSigningRoute: 'unknown' };
}

export async function reportEmployeeAgreementSignatureFailure(
  context: ExecutionContext,
  input: unknown,
  repository: EmployeeAgreementSignatureRepository,
): Promise<Result<EmployeeAgreementSignatureFailure>> {
  if (context.principal.kind !== 'user') return err({ code: 'forbidden' });
  const agreementId = readAgreementId(input);
  const attemptId = readAttemptId(input);
  const failureCode = input && typeof input === 'object' && 'failureCode' in input ? input.failureCode : undefined;
  if (!agreementId || !attemptId || (failureCode !== 'technical_failure' && failureCode !== 'timed_out' && failureCode !== 'unknown')) {
    return err({ code: 'invalid_input' });
  }
  const failure = await repository.reportFailure(context, { agreementId, attemptId, failureCode })
    ?? await repository.findOwnFailure(context, agreementId, attemptId);
  if (!failure) return err({ code: 'not_found' });
  return failure.failureCode === failureCode ? ok(asFailure(failure)) : err({ code: 'conflict' });
}

export async function getOwnEmployeeAgreementSignatureFailure(
  context: ExecutionContext,
  input: unknown,
  repository: EmployeeAgreementSignatureRepository,
): Promise<Result<EmployeeAgreementSignatureFailure>> {
  if (context.principal.kind !== 'user') return err({ code: 'forbidden' });
  const agreementId = readAgreementId(input);
  const attemptId = readAttemptId(input);
  if (!agreementId || !attemptId) return err({ code: 'invalid_input' });
  const failure = await repository.findOwnFailure(context, agreementId, attemptId);
  return failure ? ok(asFailure(failure)) : err({ code: 'not_found' });
}
