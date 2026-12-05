import { err, ok, type ExecutionContext, type Result } from '@wyatt/kernel';

type WorkforceGroupCount = { group: string; count: number };

export type PrepareWorkforceTableForSharingInput = {
  groups: readonly WorkforceGroupCount[];
  minimumGroupSize?: number;
};

export type WorkforceTableSharingDraft = {
  status: 'requires_disclosure_review';
  minimumGroupSize: number;
  groups: readonly WorkforceGroupCount[];
  total: number | null;
  smallGroupsSuppressed: boolean;
};

const minimumAllowedGroupSize = 5;

function readGroups(value: unknown) {
  if (!Array.isArray(value) || value.length === 0 || value.length > 1000) return undefined;
  const groups = new Map<string, number>();
  for (const row of value) {
    if (!row || typeof row !== 'object') return undefined;
    const { group, count } = row as Record<string, unknown>;
    if (typeof group !== 'string' || !group.trim() || group.length > 200 || group.includes('\0')
      || typeof count !== 'number' || !Number.isSafeInteger(count) || count < 0 || groups.has(group.trim())) return undefined;
    groups.set(group.trim(), count);
  }
  return groups;
}

export async function prepareWorkforceTableForSharing(
  context: ExecutionContext, input: unknown,
): Promise<Result<WorkforceTableSharingDraft>> {
  if (context.principal.kind !== 'user' || !context.principal.permissions.includes('workforce.report.sharing.prepare')) {
    return err({ code: 'forbidden' });
  }
  if (!input || typeof input !== 'object') return err({ code: 'invalid_input' });
  const { groups, minimumGroupSize = minimumAllowedGroupSize } = input as Record<string, unknown>;
  if (typeof minimumGroupSize !== 'number' || !Number.isSafeInteger(minimumGroupSize) || minimumGroupSize < minimumAllowedGroupSize) {
    return err({ code: 'invalid_input' });
  }
  const counts = readGroups(groups);
  if (!counts) return err({ code: 'invalid_input' });

  return buildWorkforceSharingDraft(counts, minimumGroupSize);
}

export function buildWorkforceSharingDraft(
  counts: ReadonlyMap<string, number>, minimumGroupSize = minimumAllowedGroupSize,
): Result<WorkforceTableSharingDraft> {
  const visibleGroups = [...counts].filter(([, count]) => count >= minimumGroupSize).map(([group, count]) => ({ group, count }));
  const smallGroupsSuppressed = visibleGroups.length !== counts.size;
  // A total paired with the visible rows would expose the omitted remainder.
  const total = smallGroupsSuppressed ? null : visibleGroups.reduce((sum, { count }) => sum + count, 0);
  if (total !== null && !Number.isSafeInteger(total)) return err({ code: 'invalid_input' });

  return ok({ status: 'requires_disclosure_review', minimumGroupSize, groups: visibleGroups, total, smallGroupsSuppressed });
}
