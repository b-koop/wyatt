import { err, ok, type ExecutionContext, type Result } from '@wyatt/kernel';

export type RecordAgreementDocumentInput = {
  readonly agreementTermId: string;
  readonly content: string;
};

export type AgreementDocument = RecordAgreementDocumentInput & { readonly documentId: string };

export interface AgreementDocumentRepository {
  record(context: ExecutionContext, input: RecordAgreementDocumentInput): Promise<string | undefined>;
  find(context: ExecutionContext, documentId: string): Promise<AgreementDocument | undefined>;
}

const UUID = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

export async function recordAgreementDocument(
  context: ExecutionContext,
  input: unknown,
  repository: AgreementDocumentRepository,
): Promise<Result<string>> {
  if (context.principal.kind !== 'user' || !context.principal.permissions.includes('workforce.agreement_document.record')) {
    return err({ code: 'forbidden' });
  }
  if (!input || typeof input !== 'object') return err({ code: 'invalid_input' });
  const { agreementTermId, content } = input as Record<string, unknown>;
  if (typeof agreementTermId !== 'string' || !UUID.test(agreementTermId)
    || typeof content !== 'string' || !content.trim() || content.length > 20000 || content.includes('\0')) {
    return err({ code: 'invalid_input' });
  }
  const documentId = await repository.record(context, { agreementTermId, content });
  return documentId ? ok(documentId) : err({ code: 'not_found' });
}

export async function getAgreementDocument(
  context: ExecutionContext,
  input: unknown,
  repository: AgreementDocumentRepository,
): Promise<Result<AgreementDocument>> {
  if (context.principal.kind !== 'user' || !context.principal.permissions.includes('workforce.agreement_document.read')) {
    return err({ code: 'forbidden' });
  }
  const id = input && typeof input === 'object' && 'documentId' in input ? input.documentId : undefined;
  if (typeof id !== 'string' || !UUID.test(id)) return err({ code: 'invalid_input' });
  const document = await repository.find(context, id);
  return document ? ok(document) : err({ code: 'not_found' });
}
