import { err, ok, type ExecutionContext } from '@wyatt/kernel';
import { isReportDate } from './financial-report.ts';

export type PrepareUsWageStatementDeliveryInput = {
  employeePrincipalId: string;
  disclosureReference: string;
  accessThrough: string;
};
export type SetUsWageStatementConsentInput = {
  disclosureReference: string;
  consent: boolean;
  formatAccessConfirmed?: boolean;
};
export type FurnishUsWageStatementInput = {
  employeePrincipalId: string;
  documentReference: string;
  noticeReference: string;
};
export type UsWageStatementDelivery = {
  taxYear: 2025;
  form: 'W-2';
  disclosureReference: string;
  accessThrough: string;
  consent: 'not_given' | 'granted' | 'withdrawn';
  documentReference: string | null;
  furnishedAt: Date | null;
};

export interface UsWageStatementDeliveryRepository {
  prepare(context: ExecutionContext, input: PrepareUsWageStatementDeliveryInput): Promise<boolean>;
  setConsent(context: ExecutionContext, input: SetUsWageStatementConsentInput): Promise<boolean>;
  furnish(context: ExecutionContext, input: FurnishUsWageStatementInput): Promise<boolean>;
  readOwn(context: ExecutionContext): Promise<UsWageStatementDelivery | undefined>;
}

function fields(input: unknown) {
  return input && typeof input === 'object' ? input as Record<string, unknown> : {};
}
function text(input: unknown) {
  return typeof input === 'string' && input.length <= 200 && !input.includes('\0') ? input.trim() || undefined : undefined;
}
function canFurnish(context: ExecutionContext) {
  return context.principal.kind === 'user' && context.principal.permissions.includes('finance.payroll.wage_statement.furnish');
}

export async function prepareUsWageStatementDelivery(context: ExecutionContext, input: unknown, repository: UsWageStatementDeliveryRepository) {
  if (!canFurnish(context)) return err({ code: 'forbidden' });
  const data = fields(input);
  const employeePrincipalId = text(data.employeePrincipalId);
  const disclosureReference = text(data.disclosureReference);
  const { accessThrough } = data;
  if (!employeePrincipalId || !disclosureReference || !isReportDate(accessThrough) || accessThrough < '2026-10-15') {
    return err({ code: 'invalid_input' });
  }
  return await repository.prepare(context, { employeePrincipalId, disclosureReference, accessThrough })
    ? ok(true as const) : err({ code: 'conflict' });
}

export async function setOwnUsWageStatementConsent(context: ExecutionContext, input: unknown, repository: UsWageStatementDeliveryRepository) {
  if (context.principal.kind !== 'user') return err({ code: 'forbidden' });
  const data = fields(input);
  const disclosureReference = text(data.disclosureReference);
  const { consent, formatAccessConfirmed } = data;
  if (!disclosureReference || typeof consent !== 'boolean' || (consent && formatAccessConfirmed !== true)) return err({ code: 'invalid_input' });
  return await repository.setConsent(context, { disclosureReference, consent })
    ? ok(true as const) : err({ code: 'conflict' });
}

export async function furnishUsWageStatement(context: ExecutionContext, input: unknown, repository: UsWageStatementDeliveryRepository) {
  if (!canFurnish(context)) return err({ code: 'forbidden' });
  const data = fields(input);
  const employeePrincipalId = text(data.employeePrincipalId);
  const noticeReference = text(data.noticeReference);
  const { documentReference } = data;
  if (!employeePrincipalId || !noticeReference || typeof documentReference !== 'string'
    || !/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(documentReference)) return err({ code: 'invalid_input' });
  return await repository.furnish(context, { employeePrincipalId, documentReference, noticeReference })
    ? ok(true as const) : err({ code: 'conflict' });
}

export async function getOwnUsWageStatementDelivery(context: ExecutionContext, repository: UsWageStatementDeliveryRepository) {
  if (context.principal.kind !== 'user') return err({ code: 'forbidden' });
  const delivery = await repository.readOwn(context);
  return delivery ? ok(delivery) : err({ code: 'not_found' });
}
