import { err, ok, type ExecutionContext, type Result } from '@wyatt/kernel';
import type { PayrollTimeDifference, PayrollTimeReconciliation, PreparedPayrollTime, ReconcilePayrollTimeInput } from '../contracts.js';
import { isCalendarDate } from './schedule-input.ts';

export interface PayrollTimeReconciliationRepository {
  findApproved(context: ExecutionContext, periodStart: string, periodEnd: string): Promise<PreparedPayrollTime[]>;
  record(context: ExecutionContext, result: PayrollTimeReconciliation): Promise<boolean>;
  find(context: ExecutionContext, reference: string): Promise<PayrollTimeReconciliation | undefined>;
}

function isText(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0 && !/[\u0000-\u001f\u007f]/.test(value);
}

function readEntries<T>(value: unknown, read: (entry: Record<string, unknown>) => T | undefined): Map<string, T> | undefined {
  if (!Array.isArray(value)) return undefined;
  const entries = new Map<string, T>();
  for (const entry of value) {
    if (!entry || typeof entry !== 'object') return undefined;
    const { workedShiftId } = entry;
    if (typeof workedShiftId !== 'string' || !/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(workedShiftId)) {
      return undefined;
    }
    const id = workedShiftId.toLowerCase();
    const data = read(entry);
    if (data === undefined || entries.has(id)) return undefined;
    entries.set(id, data);
  }
  return entries;
}

export async function reconcilePayrollTime(
  context: ExecutionContext,
  input: unknown,
  repository: PayrollTimeReconciliationRepository,
): Promise<Result<PayrollTimeReconciliation>> {
  if (context.principal.kind !== 'user' || !context.principal.permissions.includes('timekeeping.payroll_reconciliation.perform')) {
    return err({ code: 'forbidden' });
  }
  if (!input || typeof input !== 'object') return err({ code: 'invalid_input' });
  const { reconciliationReference, periodStart, periodEnd, prepared, notes } = input as Record<string, unknown>;
  if (!isText(reconciliationReference) || typeof periodStart !== 'string' || !isCalendarDate(periodStart) ||
      typeof periodEnd !== 'string' || !isCalendarDate(periodEnd) || periodStart > periodEnd) return err({ code: 'invalid_input' });
  const preparedTimes = readEntries(prepared, entry =>
    typeof entry.workedMilliseconds === 'number' && Number.isSafeInteger(entry.workedMilliseconds) &&
    entry.workedMilliseconds >= 0 ? entry.workedMilliseconds : undefined,
  );
  const notesByShift = readEntries(notes, entry => isText(entry.note) ? entry.note.trim() : undefined);
  if (!preparedTimes || !notesByShift) return err({ code: 'invalid_input' });

  const approved = await repository.findApproved(context, periodStart, periodEnd);
  if (approved.some(entry => !Number.isSafeInteger(entry.workedMilliseconds) || entry.workedMilliseconds < 0)) {
    return err({ code: 'conflict' });
  }
  const approvedTimes = new Map(approved.map(entry => [entry.workedShiftId, entry.workedMilliseconds]));
  const differences: PayrollTimeDifference[] = [];
  for (const workedShiftId of new Set([...approvedTimes.keys(), ...preparedTimes.keys()])) {
    const approvedMilliseconds = approvedTimes.get(workedShiftId) ?? null;
    const preparedMilliseconds = preparedTimes.get(workedShiftId) ?? null;
    if (approvedMilliseconds === preparedMilliseconds) continue;
    const note = notesByShift.get(workedShiftId);
    notesByShift.delete(workedShiftId);
    differences.push({ workedShiftId, approvedMilliseconds, preparedMilliseconds, ...(note ? { note } : {}) });
  }
  if (notesByShift.size > 0) return err({ code: 'invalid_input' });

  const status = differences.some(difference => !difference.note) ? 'needs_documentation' : 'documented';
  const result: PayrollTimeReconciliation = {
    reconciliationReference: reconciliationReference.trim(), periodStart, periodEnd, approved, differences, status,
    prepared: [...preparedTimes].map(([workedShiftId, workedMilliseconds]) => ({ workedShiftId, workedMilliseconds })),
    notes: differences.flatMap(({ workedShiftId, note }) => note ? [{ workedShiftId, note }] : []),
  };
  if (status === 'needs_documentation') return ok(result);
  return await repository.record(context, result) ? ok(result) : err({ code: 'conflict' });
}

export async function getPayrollTimeReconciliation(
  context: ExecutionContext,
  input: unknown,
  repository: PayrollTimeReconciliationRepository,
): Promise<Result<PayrollTimeReconciliation>> {
  if (context.principal.kind !== 'user' || !context.principal.permissions.includes('timekeeping.payroll_reconciliation.read')) {
    return err({ code: 'forbidden' });
  }
  const reference = input && typeof input === 'object' && 'reconciliationReference' in input ? input.reconciliationReference : undefined;
  if (!isText(reference)) return err({ code: 'invalid_input' });
  const result = await repository.find(context, reference.trim());
  return result ? ok(result) : err({ code: 'not_found' });
}
