import { err, ok, type ExecutionContext } from '@wyatt/kernel';

export type AlternateConcernContact = { contactPrincipalId: string; contactName: string; method: 'plain_text_message' };
export type SubmitAccessibleConcernInput = { contactPrincipalId: string; message: string };
export type AccessibleConcernForTriage = { reportId: string; message: string; receivedAt: Date };

export interface AccessibleConcernRepository {
  findContact(context: ExecutionContext): Promise<Omit<AlternateConcernContact, 'method'> | undefined>;
  submit(context: ExecutionContext, input: SubmitAccessibleConcernInput): Promise<string | undefined>;
  listForTriage(context: ExecutionContext): Promise<readonly AccessibleConcernForTriage[]>;
}

const uuid = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

export async function getAlternateConcernContact(context: ExecutionContext, repository: AccessibleConcernRepository) {
  if (context.principal.kind !== 'user') return err({ code: 'forbidden' });
  const contact = await repository.findContact(context);
  return contact ? ok({ ...contact, method: 'plain_text_message' as const }) : err({ code: 'not_found' });
}

export async function submitAccessibleConcern(context: ExecutionContext, input: unknown, repository: AccessibleConcernRepository) {
  if (context.principal.kind !== 'user') return err({ code: 'forbidden' });
  if (!input || typeof input !== 'object') return err({ code: 'invalid_input' });
  const { contactPrincipalId, message } = input as Record<string, unknown>;
  if (typeof contactPrincipalId !== 'string' || !uuid.test(contactPrincipalId) ||
    typeof message !== 'string' || message.length > 4000 || message.includes('\0') || !message.trim()) {
    return err({ code: 'invalid_input' });
  }
  const id = await repository.submit(context, { contactPrincipalId: contactPrincipalId.toLowerCase(), message: message.trim() });
  return id ? ok(id) : err({ code: 'not_found' });
}

export async function listAccessibleConcernsForTriage(context: ExecutionContext, repository: AccessibleConcernRepository) {
  if (context.principal.kind !== 'user' || !context.principal.permissions.includes('workforce.accessible_concern.triage')) {
    return err({ code: 'forbidden' });
  }
  return ok(await repository.listForTriage(context));
}
