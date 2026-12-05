import { err, ok, type ExecutionContext } from '@wyatt/kernel';
import type { CriticalSuccessionRole, SuccessionCoverage, SuccessionEvidence } from '../contracts.ts';
import { isNonEmptySafeText } from './validation.ts';

export interface SuccessionCoverageRepository {
  recordRole(context: ExecutionContext, role: CriticalSuccessionRole): Promise<boolean>;
  recordEvidence(context: ExecutionContext, evidence: SuccessionEvidence): Promise<boolean>;
  list(context: ExecutionContext): Promise<readonly SuccessionCoverage[]>;
}

function can(context: ExecutionContext, permission: string) {
  return context.principal.kind === 'user' && context.principal.permissions.includes(permission);
}

function fields(input: unknown): Record<string, unknown> {
  return input && typeof input === 'object' && !Array.isArray(input) ? input as Record<string, unknown> : {};
}

function uuid(value: unknown): value is string {
  return typeof value === 'string' && /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(value);
}

export async function recordCriticalSuccessionRole(context: ExecutionContext, input: unknown, repository: SuccessionCoverageRepository) {
  if (!can(context, 'talent.succession.coverage.record')) return err({ code: 'forbidden' });
  const { roleId, title } = fields(input);
  if (!uuid(roleId) || !isNonEmptySafeText(title) || title.length > 200) return err({ code: 'invalid_input' });

  return await repository.recordRole(context, { roleId, title: title.trim() })
    ? ok(true as const) : err({ code: 'conflict' });
}

export async function recordSuccessionEvidence(context: ExecutionContext, input: unknown, repository: SuccessionCoverageRepository) {
  const { roleId, kind, recordReference } = fields(input);
  if (kind !== 'readiness_assessment' && kind !== 'confirmed_appointment') return err({ code: 'invalid_input' });
  const permission = kind === 'readiness_assessment'
    ? 'talent.succession.coverage.record' : 'talent.succession.appointment.record';
  if (!can(context, permission)) return err({ code: 'forbidden' });
  if (!uuid(roleId) || !isNonEmptySafeText(recordReference) || recordReference.length > 200) return err({ code: 'invalid_input' });

  return await repository.recordEvidence(context, { roleId, kind, recordReference: recordReference.trim() })
    ? ok(true as const) : err({ code: 'conflict' });
}

export async function reviewSuccessionCoverage(context: ExecutionContext, repository: SuccessionCoverageRepository) {
  if (!can(context, 'talent.succession.coverage.read')) return err({ code: 'forbidden' });
  return ok(await repository.list(context));
}
