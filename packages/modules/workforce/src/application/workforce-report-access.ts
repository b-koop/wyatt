import { err, ok, type ExecutionContext } from '@wyatt/kernel';

const detailPermission = 'workforce.report.assignment_detail.read';
const reviewPermission = 'workforce.report.access.review';

export type WorkforceReportAccessRequestId = { requestId: string };
export type RequestWorkforceReportAccessInput = WorkforceReportAccessRequestId & {
  profileId: string;
  purpose: 'assignment_review' | 'staffing_planning';
};
export type WorkforceReportAccessDecision = RequestWorkforceReportAccessInput & {
  requesterId: string;
  requesterHadDetailPermission: boolean;
  outcome: 'granted' | 'denied';
  reviewedBy: string;
  reviewedAt: Date;
};
export type WorkforceReportAssignmentDetail = { jobTitle: string; workLocation: string | null };

export interface WorkforceReportAccessRepository {
  request(context: ExecutionContext, input: RequestWorkforceReportAccessInput, canReadDetail: boolean): Promise<boolean>;
  decide(context: ExecutionContext, requestId: string): Promise<void>;
  getDecision(context: ExecutionContext, requestId: string): Promise<WorkforceReportAccessDecision | undefined>;
  readDetail(context: ExecutionContext, requestId: string): Promise<WorkforceReportAssignmentDetail | undefined>;
}

function fields(input: unknown): Record<string, unknown> {
  return input && typeof input === 'object' ? input as Record<string, unknown> : {};
}

function uuid(value: unknown): value is string {
  return typeof value === 'string' && /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(value);
}

function can(context: ExecutionContext, permission: string) {
  return context.principal.kind === 'user' && context.principal.permissions.includes(permission);
}

export async function requestWorkforceReportAccess(context: ExecutionContext, input: unknown, repository: WorkforceReportAccessRepository) {
  if (context.principal.kind !== 'user') return err({ code: 'forbidden' });
  const { requestId, profileId, purpose } = fields(input);
  if (!uuid(requestId) || !uuid(profileId) || (purpose !== 'assignment_review' && purpose !== 'staffing_planning')) {
    return err({ code: 'invalid_input' });
  }
  return await repository.request(context, { requestId, profileId, purpose }, can(context, detailPermission))
    ? ok(true as const) : err({ code: 'conflict' });
}

export async function reviewWorkforceReportAccess(context: ExecutionContext, input: unknown, repository: WorkforceReportAccessRepository) {
  if (!can(context, reviewPermission)) return err({ code: 'forbidden' });
  const { requestId } = fields(input);
  if (!uuid(requestId)) return err({ code: 'invalid_input' });
  await repository.decide(context, requestId);
  const decision = await repository.getDecision(context, requestId);
  return decision ? ok(decision) : err({ code: 'not_found' });
}

export async function getWorkforceReportAccessDecision(context: ExecutionContext, input: unknown, repository: WorkforceReportAccessRepository) {
  if (!can(context, reviewPermission)) return err({ code: 'forbidden' });
  const { requestId } = fields(input);
  if (!uuid(requestId)) return err({ code: 'invalid_input' });
  const decision = await repository.getDecision(context, requestId);
  return decision ? ok(decision) : err({ code: 'not_found' });
}

export async function readAuthorizedWorkforceReport(context: ExecutionContext, input: unknown, repository: WorkforceReportAccessRepository) {
  if (!can(context, detailPermission)) return err({ code: 'forbidden' });
  const { requestId } = fields(input);
  if (!uuid(requestId)) return err({ code: 'invalid_input' });
  const detail = await repository.readDetail(context, requestId);
  return detail ? ok(detail) : err({ code: 'forbidden' });
}
