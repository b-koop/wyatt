import { err, ok, type ExecutionContext } from '@wyatt/kernel';

export type DesignateUrgentSafetyResponderInput = { responderPrincipalId: string };
export type EscalateUrgentSafetyConcernInput = { location: string; immediateRisk: string };
export type EscalateEmployeeConcernRiskInput = EscalateUrgentSafetyConcernInput & { concernId: string };
export type UrgentSafetyAlert = EscalateUrgentSafetyConcernInput & { alertId: string; receivedAt: Date };

export interface UrgentSafetyRepository {
  designate(context: ExecutionContext, responderPrincipalId: string): Promise<boolean>;
  escalate(context: ExecutionContext, input: EscalateUrgentSafetyConcernInput): Promise<string | undefined>;
  escalateCase(context: ExecutionContext, input: EscalateEmployeeConcernRiskInput): Promise<string | undefined>;
  list(context: ExecutionContext): Promise<readonly UrgentSafetyAlert[]>;
}

const uuid = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

function hasPermission(context: ExecutionContext, permission: string): boolean {
  return context.principal.kind === 'user' && context.principal.permissions.includes(permission);
}

function readText(value: unknown, maxLength: number): string | undefined {
  return typeof value === 'string' && value.length <= maxLength && !value.includes('\0')
    ? value.trim() || undefined : undefined;
}

export async function designateUrgentSafetyResponder(context: ExecutionContext, input: unknown, repository: UrgentSafetyRepository) {
  if (!hasPermission(context, 'workforce.urgent_safety.designate')) return err({ code: 'forbidden' });
  const id = input && typeof input === 'object' && 'responderPrincipalId' in input ? input.responderPrincipalId : undefined;
  if (typeof id !== 'string' || !uuid.test(id)) {
    return err({ code: 'invalid_input' });
  }
  return await repository.designate(context, id.toLowerCase()) ? ok(true as const) : err({ code: 'conflict' });
}

function readAlert(input: Record<string, unknown>): EscalateUrgentSafetyConcernInput | undefined {
  const location = readText(input.location, 200);
  const immediateRisk = readText(input.immediateRisk, 1000);
  return location && immediateRisk ? { location, immediateRisk } : undefined;
}

export async function escalateUrgentSafetyConcern(context: ExecutionContext, input: unknown, repository: UrgentSafetyRepository) {
  if (!hasPermission(context, 'workforce.urgent_safety.escalate')) return err({ code: 'forbidden' });
  if (!input || typeof input !== 'object') return err({ code: 'invalid_input' });
  const alert = readAlert(input as Record<string, unknown>);
  if (!alert) return err({ code: 'invalid_input' });
  const id = await repository.escalate(context, alert);
  return id ? ok(id) : err({ code: 'not_found' });
}

export async function listUrgentSafetyAlerts(context: ExecutionContext, repository: UrgentSafetyRepository) {
  if (!hasPermission(context, 'workforce.urgent_safety.respond')) return err({ code: 'forbidden' });
  return ok(await repository.list(context));
}

export async function escalateEmployeeConcernRisk(context: ExecutionContext, input: unknown, repository: UrgentSafetyRepository) {
  if (!hasPermission(context, 'workforce.employee_manager_concern.triage')) return err({ code: 'forbidden' });
  if (!input || typeof input !== 'object') return err({ code: 'invalid_input' });
  const data = input as Record<string, unknown>;
  const alert = readAlert(data);
  if (!alert || typeof data.concernId !== 'string' || !uuid.test(data.concernId)) return err({ code: 'invalid_input' });
  const id = await repository.escalateCase(context, { ...alert, concernId: data.concernId });
  return id ? ok(id) : err({ code: 'not_found' });
}
