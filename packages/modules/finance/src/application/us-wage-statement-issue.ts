import { err, ok, type ExecutionContext } from '@wyatt/kernel';

export type ReportUsWageStatementIssueInput = { issueId: string; issue: string };
export type ReviewUsWageStatementIssueInput = { issueId: string } & (
  | { decision: 'no_correction' }
  | { decision: 'correction_required'; correctionId: string }
);
export type UsWageStatementIssue = ReportUsWageStatementIssueInput & {
  employeePrincipalId: string;
  decision: 'pending_review' | 'no_correction' | 'correction_required';
  correctionId: string | null;
};

export interface UsWageStatementIssueRepository {
  report(context: ExecutionContext, input: ReportUsWageStatementIssueInput): Promise<boolean>;
  listPending(context: ExecutionContext): Promise<readonly UsWageStatementIssue[]>;
  review(context: ExecutionContext, input: ReviewUsWageStatementIssueInput): Promise<boolean>;
  readOwn(context: ExecutionContext, id: string): Promise<UsWageStatementIssue | undefined>;
}

function fields(value: unknown) {
  return value && typeof value === 'object' ? value as Record<string, unknown> : {};
}

function readId(value: unknown) {
  return typeof value === 'string' && /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(value) ? value : undefined;
}

function canReview(context: ExecutionContext) {
  return context.principal.kind === 'user' && context.principal.permissions.includes('finance.payroll.wage_correction.file');
}

export async function reportOwnUsWageStatementIssue(context: ExecutionContext, input: unknown, repository: UsWageStatementIssueRepository) {
  if (context.principal.kind !== 'user') return err({ code: 'forbidden' });
  const data = fields(input);
  const issueId = readId(data.issueId);
  const { issue } = data;
  if (!issueId || typeof issue !== 'string' || !issue.trim() || issue.length > 1000 || issue.includes('\0')) return err({ code: 'invalid_input' });
  return await repository.report(context, { issueId, issue: issue.trim() }) ? ok(true as const) : err({ code: 'conflict' });
}

export async function getOwnUsWageStatementIssue(context: ExecutionContext, input: unknown, repository: UsWageStatementIssueRepository) {
  if (context.principal.kind !== 'user') return err({ code: 'forbidden' });
  const issueId = readId(fields(input).issueId);
  if (!issueId) return err({ code: 'invalid_input' });
  const issue = await repository.readOwn(context, issueId);
  return issue ? ok(issue) : err({ code: 'not_found' });
}

export async function listPendingUsWageStatementIssues(context: ExecutionContext, repository: UsWageStatementIssueRepository) {
  return canReview(context) ? ok(await repository.listPending(context)) : err({ code: 'forbidden' });
}

export async function reviewUsWageStatementIssue(context: ExecutionContext, input: unknown, repository: UsWageStatementIssueRepository) {
  if (!canReview(context)) return err({ code: 'forbidden' });
  const data = fields(input);
  const issueId = readId(data.issueId);
  if (!issueId) return err({ code: 'invalid_input' });
  const correctionId = readId(data.correctionId);
  const review = data.decision === 'no_correction' && data.correctionId === undefined
    ? { issueId, decision: 'no_correction' as const }
    : data.decision === 'correction_required' && correctionId
      ? { issueId, decision: 'correction_required' as const, correctionId }
      : undefined;
  if (!review) return err({ code: 'invalid_input' });
  return await repository.review(context, review) ? ok(true as const) : err({ code: 'conflict' });
}
