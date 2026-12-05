import { err, ok, type ExecutionContext } from '@wyatt/kernel';

export type RequestContractorDetailInput = { contractorProfileId: string; field: string };
export type SubmitOwnContractorDetailInput = { requestId: string; value: string };
export type ContractorDetailRequestStatus = { requestId: string; field: string; status: 'missing' | 'submitted' };

export interface ContractorDetailRequestRepository {
  request(context: ExecutionContext, input: RequestContractorDetailInput): Promise<string | undefined>;
  submit(context: ExecutionContext, input: SubmitOwnContractorDetailInput): Promise<boolean>;
  list(context: ExecutionContext, contractorProfileId: string): Promise<readonly ContractorDetailRequestStatus[]>;
}

const uuid = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
function readText(value: unknown, limit: number) {
  return typeof value === 'string' && value.length <= limit && !value.includes('\0') ? value.trim() || undefined : undefined;
}

function canManage(context: ExecutionContext) {
  return context.principal.kind === 'user' && context.principal.permissions.includes('workforce.contractor_details.manage');
}

export async function requestContractorDetail(context: ExecutionContext, input: unknown, repository: ContractorDetailRequestRepository) {
  if (!canManage(context)) return err({ code: 'forbidden' });
  if (!input || typeof input !== 'object') return err({ code: 'invalid_input' });
  const { contractorProfileId, field: rawField } = input as Record<string, unknown>;
  const field = readText(rawField, 200);
  if (typeof contractorProfileId !== 'string' || !uuid.test(contractorProfileId) || !field) return err({ code: 'invalid_input' });
  const id = await repository.request(context, { contractorProfileId, field });
  return id ? ok(id) : err({ code: 'conflict' });
}

export async function submitOwnContractorDetail(context: ExecutionContext, input: unknown, repository: ContractorDetailRequestRepository) {
  if (context.principal.kind !== 'user') return err({ code: 'forbidden' });
  if (!input || typeof input !== 'object') return err({ code: 'invalid_input' });
  const { requestId, value: rawValue } = input as Record<string, unknown>;
  const value = readText(rawValue, 2000);
  if (typeof requestId !== 'string' || !uuid.test(requestId) || !value) return err({ code: 'invalid_input' });
  return await repository.submit(context, { requestId, value }) ? ok(true as const) : err({ code: 'not_found' });
}

export async function listContractorDetailRequestStatuses(context: ExecutionContext, input: unknown, repository: ContractorDetailRequestRepository) {
  if (!canManage(context)) return err({ code: 'forbidden' });
  const id = input && typeof input === 'object' && 'contractorProfileId' in input ? input.contractorProfileId : undefined;
  if (typeof id !== 'string' || !uuid.test(id)) return err({ code: 'invalid_input' });
  return ok(await repository.list(context, id));
}
