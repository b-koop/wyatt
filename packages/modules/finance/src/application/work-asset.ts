import { err, ok, type ExecutionContext, type Result } from '@wyatt/kernel';
import type { RecordWorkAssetAcquisitionInput, WorkAssetAcquisition } from '../contracts.js';

export interface WorkAssetRepository {
  record(context: ExecutionContext, input: RecordWorkAssetAcquisitionInput): Promise<string | undefined>;
  find(context: ExecutionContext, id: string): Promise<WorkAssetAcquisition | undefined>;
}

function isText(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0 && !/[\u0000-\u001f\u007f]/.test(value);
}

export async function recordWorkAssetAcquisition(
  context: ExecutionContext,
  input: unknown,
  repository: WorkAssetRepository,
): Promise<Result<string>> {
  if (context.principal.kind !== 'user' || !context.principal.permissions.includes('finance.work_asset.record')) {
    return err({ code: 'forbidden' });
  }
  if (!input || typeof input !== 'object') return err({ code: 'invalid_input' });
  const { assetReference, description, amountMinor, currency, accountingClassification, custodianReference } =
    input as Record<string, unknown>;
  if (!isText(assetReference) || !isText(description) || !isText(accountingClassification) || !isText(custodianReference) ||
      typeof amountMinor !== 'number' || !Number.isSafeInteger(amountMinor) || amountMinor <= 0 ||
      typeof currency !== 'string' || !/^[A-Z]{3}$/.test(currency)) return err({ code: 'invalid_input' });

  const id = await repository.record(context, {
    assetReference: assetReference.trim(), description: description.trim(), amountMinor, currency,
    accountingClassification: accountingClassification.trim(), custodianReference: custodianReference.trim(),
  });
  return id ? ok(id) : err({ code: 'conflict' });
}

export async function getWorkAssetAcquisition(
  context: ExecutionContext,
  input: unknown,
  repository: WorkAssetRepository,
): Promise<Result<WorkAssetAcquisition>> {
  if (context.principal.kind !== 'user' || !context.principal.permissions.includes('finance.work_asset.read')) {
    return err({ code: 'forbidden' });
  }
  const id = input && typeof input === 'object' && 'assetId' in input ? input.assetId : undefined;
  if (typeof id !== 'string' || !/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(id)) return err({ code: 'invalid_input' });
  const asset = await repository.find(context, id);
  return asset ? ok(asset) : err({ code: 'not_found' });
}
