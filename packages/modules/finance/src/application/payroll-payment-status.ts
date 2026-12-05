import { err, ok, type ExecutionContext } from '@wyatt/kernel';

export type RecordPayrollPaymentObservationInput = {
  payrollId: string;
  outcome: 'completed' | 'unresolved';
  sourceReference: string;
};
export type PayrollPaymentStatus =
  | { payrollId: string; status: 'pending' }
  | { payrollId: string; status: RecordPayrollPaymentObservationInput['outcome']; sourceReference: string; observedAt: Date };

export interface PayrollPaymentStatusRepository {
  record(context: ExecutionContext, input: RecordPayrollPaymentObservationInput): Promise<boolean>;
  read(context: ExecutionContext, payrollId: string): Promise<PayrollPaymentStatus | undefined>;
}

function fields(input: unknown) {
  return input && typeof input === 'object' ? input as Record<string, unknown> : {};
}

function readId(value: unknown) {
  return typeof value === 'string' && /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(value) ? value : undefined;
}

export async function recordPayrollPaymentObservation(
  context: ExecutionContext, input: unknown, repository: PayrollPaymentStatusRepository,
) {
  if (context.principal.kind !== 'user' || !context.principal.permissions.includes('finance.payroll.payment.observe')) {
    return err({ code: 'forbidden' });
  }
  const data = fields(input);
  const payrollId = readId(data.payrollId);
  const { outcome, sourceReference } = data;
  if (!payrollId || (outcome !== 'completed' && outcome !== 'unresolved')
    || typeof sourceReference !== 'string' || !sourceReference.trim() || sourceReference.length > 200 || sourceReference.includes('\0')) {
    return err({ code: 'invalid_input' });
  }
  return await repository.record(context, { payrollId, outcome, sourceReference: sourceReference.trim() })
    ? ok(true as const) : err({ code: 'conflict' });
}

export async function getPayrollPaymentStatus(context: ExecutionContext, input: unknown, repository: PayrollPaymentStatusRepository) {
  if (context.principal.kind !== 'user' || !context.principal.permissions.includes('finance.payroll.payment.read')) {
    return err({ code: 'forbidden' });
  }
  const payrollId = readId(fields(input).payrollId);
  if (!payrollId) return err({ code: 'invalid_input' });
  const status = await repository.read(context, payrollId);
  return status ? ok(status) : err({ code: 'not_found' });
}
