import type { ApprovalRule } from '../contracts.ts';

export interface ApprovalVote {
  readonly principalId: string;
  readonly decision: 'approved' | 'rejected' | null;
  readonly reason: string | null;
}

export interface ApprovalResolution {
  readonly status: 'pending' | 'approved' | 'rejected';
  readonly reasons: readonly string[];
  readonly actionablePrincipalIds: readonly string[];
}

type NodeResolution = ApprovalResolution;

export function resolveApprovalRule(
  rule: ApprovalRule,
  votesByGroup: ReadonlyMap<string, readonly ApprovalVote[]>,
): ApprovalResolution {
  return resolve(rule, votesByGroup);
}

export function parseApprovalRule(value: unknown): ApprovalRule {
  return (typeof value === 'string' ? JSON.parse(value) : value) as ApprovalRule;
}

function resolve(rule: ApprovalRule, votesByGroup: ReadonlyMap<string, readonly ApprovalVote[]>): NodeResolution {
  if ('groupId' in rule) {
    const votes = votesByGroup.get(rule.groupId) ?? [];
    const approved = votes.filter((vote) => vote.decision === 'approved').length;
    const approvedVotes = votes.filter((vote) => vote.decision === 'approved');
    const rejectedVotes = votes.filter((vote) => vote.decision === 'rejected');
    const pending = votes.filter((vote) => vote.decision === null);
    const status = rule.mode === 'oneOf'
      ? approvedVotes.length > 0 ? 'approved' : pending.length === 0 ? 'rejected' : 'pending'
      : rejectedVotes.length > 0 ? 'rejected' : pending.length === 0 ? 'approved' : 'pending';
    const decidedVotes = status === 'approved' ? approvedVotes : status === 'rejected' ? rejectedVotes : [];
    return {
      status,
      reasons: decidedVotes.flatMap((vote) => vote.reason ? [vote.reason] : []),
      actionablePrincipalIds: status === 'pending'
        ? rule.mode === 'oneOf' && approved > 0 ? [] : pending.map((vote) => vote.principalId)
        : [],
    };
  }

  const isAllOf = 'allOf' in rule;
  const childRules = isAllOf ? rule.allOf : rule.oneOf;
  const children = childRules.map((child) => resolve(child, votesByGroup));
  const status = isAllOf
    ? children.some((child) => child.status === 'rejected') ? 'rejected'
      : children.every((child) => child.status === 'approved') ? 'approved' : 'pending'
    : children.some((child) => child.status === 'approved') ? 'approved'
      : children.every((child) => child.status === 'rejected') ? 'rejected' : 'pending';
  const reasons = status === 'rejected'
    ? children.filter((child) => child.status === 'rejected').flatMap((child) => child.reasons)
    : status === 'approved'
      ? children.filter((child) => child.status === 'approved').flatMap((child) => child.reasons)
      : [];
  if (status !== 'pending') return { status, reasons, actionablePrincipalIds: [] };
  const unresolved = children.filter((child) => child.status === 'pending');
  return {
    status,
    reasons,
    actionablePrincipalIds: unresolved.flatMap((child) => child.actionablePrincipalIds),
  };
}
