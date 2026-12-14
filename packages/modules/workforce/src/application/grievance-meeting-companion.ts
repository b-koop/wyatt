import { err, ok, type ExecutionContext } from '@wyatt/kernel';

export type InviteToGrievanceMeetingInput = {
  grievanceId: string;
  jurisdiction: 'GB';
  startsAt: Date;
  policyReference: string;
};
export type RequestGrievanceMeetingCompanionInput = { meetingId: string; companionName: string };
export type RespondToGrievanceMeetingCompanionInput = {
  meetingId: string;
  decision: 'approved' | 'declined';
  response: string;
};
export type GrievanceMeetingCompanion = {
  policyReference: string;
  startsAt: Date;
  companionName: string | null;
  requestedAt: Date | null;
  decision: RespondToGrievanceMeetingCompanionInput['decision'] | null;
  response: string | null;
  respondedAt: Date | null;
};

export interface GrievanceMeetingCompanionRepository {
  invite(context: ExecutionContext, input: InviteToGrievanceMeetingInput): Promise<string | undefined>;
  request(context: ExecutionContext, input: RequestGrievanceMeetingCompanionInput): Promise<boolean>;
  respond(context: ExecutionContext, input: RespondToGrievanceMeetingCompanionInput): Promise<boolean>;
  find(context: ExecutionContext, meetingId: string, canAssess: boolean): Promise<GrievanceMeetingCompanion | undefined>;
}

const uuid = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

function readFields(input: unknown): Record<string, unknown> {
  return input && typeof input === 'object' ? input as Record<string, unknown> : {};
}
function isId(value: unknown): value is string {
  return typeof value === 'string' && uuid.test(value);
}
function text(value: unknown, max: number): string | undefined {
  return typeof value === 'string' && value.length <= max && !value.includes('\0') ? value.trim() || undefined : undefined;
}
function canAssess(context: ExecutionContext): boolean {
  return context.principal.kind === 'user' && context.principal.permissions.includes('workforce.employee_grievance.assess');
}

export async function inviteToGrievanceMeeting(context: ExecutionContext, input: unknown, repository: GrievanceMeetingCompanionRepository) {
  if (!canAssess(context)) return err({ code: 'forbidden' });
  const { grievanceId, jurisdiction, startsAt, policyReference: reference } = readFields(input);
  const policyReference = text(reference, 500);
  if (!isId(grievanceId) || jurisdiction !== 'GB' || !(startsAt instanceof Date) ||
    !Number.isFinite(startsAt.getTime()) || startsAt <= context.now || !policyReference) return err({ code: 'invalid_input' });
  const id = await repository.invite(context, { grievanceId, jurisdiction, startsAt, policyReference });
  return id ? ok(id) : err({ code: 'not_found' });
}

export async function requestGrievanceMeetingCompanion(context: ExecutionContext, input: unknown, repository: GrievanceMeetingCompanionRepository) {
  if (context.principal.kind !== 'user') return err({ code: 'forbidden' });
  const { meetingId, companionName: name } = readFields(input);
  const companionName = text(name, 200);
  if (!isId(meetingId) || !companionName) return err({ code: 'invalid_input' });
  return await repository.request(context, { meetingId, companionName }) ? ok(true as const) : err({ code: 'not_found' });
}

export async function respondToGrievanceMeetingCompanion(context: ExecutionContext, input: unknown, repository: GrievanceMeetingCompanionRepository) {
  if (!canAssess(context)) return err({ code: 'forbidden' });
  const { meetingId, decision, response: wording } = readFields(input);
  const response = text(wording, 2000);
  if (!isId(meetingId) || (decision !== 'approved' && decision !== 'declined') || !response) return err({ code: 'invalid_input' });
  return await repository.respond(context, { meetingId, decision, response }) ? ok(true as const) : err({ code: 'not_found' });
}

export async function getGrievanceMeetingCompanion(context: ExecutionContext, input: unknown, repository: GrievanceMeetingCompanionRepository) {
  if (context.principal.kind !== 'user') return err({ code: 'forbidden' });
  const { meetingId } = readFields(input);
  if (!isId(meetingId)) return err({ code: 'invalid_input' });
  const meeting = await repository.find(context, meetingId, canAssess(context));
  return meeting ? ok(meeting) : err({ code: 'not_found' });
}
