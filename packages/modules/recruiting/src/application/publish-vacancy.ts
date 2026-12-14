import { err, ok, type ExecutionContext, type Result } from '@wyatt/kernel';
import type { PublicationInput, PublishedVacancy, VacancyRepository } from './vacancy-ports.js';
import type { ApprovalGate } from '@wyatt/workflow/contracts';

export async function publishVacancy(
  context: ExecutionContext,
  input: unknown,
  repository: VacancyRepository,
  approvalGate?: ApprovalGate,
): Promise<Result<PublishedVacancy>> {
  if (!context.principal.permissions.includes('recruiting.vacancy.publish')) return err({ code: 'forbidden' });
  if (!isPublicationInput(input)
    || (input.closesAt !== undefined && input.closesAt.getTime() <= context.now.getTime())) {
    return err({ code: 'invalid_input' });
  }
  const requisition = await repository.getRequisition(context.organizationId, input.requisitionId);
  if (!requisition) return err({ code: 'not_found' });
  if (requisition.status !== 'sourcing') return err({ code: 'conflict' });
  if (!approvalGate) return err({ code: 'internal' });
  const approvalStatus = await approvalGate({ action: 'recruiting.vacancy.publish', subjectId: requisition.id });
  if (!approvalStatus.configured || approvalStatus.status !== 'approved') {
    const reasons = approvalStatus.configured && approvalStatus.status === 'pending' && approvalStatus.reasons.length === 0
      ? ['Hiring manager approval']
      : approvalStatus.reasons.length ? approvalStatus.reasons : ['recruiting.vacancy.publish'];
    return err({
      code: 'conflict',
      details: { missingApprovals: [...reasons] },
    });
  }
  const existing = await repository.publish(context.organizationId, input, context.now);
  if (!existing) return err({ code: 'conflict' });
  return ok(existing);
}

function isPublicationInput(value: unknown): value is PublicationInput {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return false;
  const record = value as Record<string, unknown>;
  const keys = ['requisitionId', 'essentialCriteria', 'applicationSteps', 'applicationRoute', 'accessNeedsContact'];
  const hasClosesAt = 'closesAt' in record;
  if (Object.keys(record).length !== keys.length + Number(hasClosesAt) || !keys.every((key) => key in record)) return false;
  if (hasClosesAt && (!(record.closesAt instanceof Date) || !Number.isFinite(record.closesAt.getTime()))) return false;
  return typeof record.requisitionId === 'string'
    && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(record.requisitionId)
    && isTextList(record.essentialCriteria)
    && isTextList(record.applicationSteps)
    && isText(record.applicationRoute)
    && isText(record.accessNeedsContact);
}

function isTextList(value: unknown): value is readonly string[] {
  return Array.isArray(value) && value.length > 0 && value.every(isText);
}

function isText(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0 && !/[\u0000-\u001f\u007f]/.test(value);
}
