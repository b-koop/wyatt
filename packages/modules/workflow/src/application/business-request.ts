import { ROUTINE_POLICY_QUESTION_AREA, type ResolveRoutinePolicyQuestionInput } from '../contracts.js';
import { err, ok, type ExecutionContext, type Result } from '@wyatt/kernel';
import { DECIDE_APPROVAL_PERMISSION } from './approval-policy-request.ts';
import type { BusinessRequestReceipt, RoutinePolicyQuestionTriage, ConfigureBusinessRequestRouteInput, ManageRestrictedBusinessReviewInput, RecordRestrictedBusinessRequestInformationInput, RestrictedBusinessReview, RequestBusinessInformationInput, SubmitBusinessRequestInput, SupplyBusinessInformationInput } from '../contracts.js';

export interface BusinessRequestRepository {
  findRoute(context: ExecutionContext, businessArea: string): Promise<ConfigureBusinessRequestRouteInput | undefined>;
  configureRoute(context: ExecutionContext, input: ConfigureBusinessRequestRouteInput): Promise<boolean>;
  submit(context: ExecutionContext, input: SubmitBusinessRequestInput): Promise<string | undefined>;
  requestInformation(context: ExecutionContext, input: RequestBusinessInformationInput): Promise<boolean>;
  supplyInformation(context: ExecutionContext, input: SupplyBusinessInformationInput): Promise<boolean>;
  recordRestrictedInformation(context: ExecutionContext, input: RecordRestrictedBusinessRequestInformationInput): Promise<boolean>;
  manageRestrictedReview(context: ExecutionContext, input: ManageRestrictedBusinessReviewInput): Promise<boolean>;
  findRestrictedReview(context: ExecutionContext, requestId: string): Promise<RestrictedBusinessReview | undefined>;
  resolveRoutinePolicyQuestion(context: ExecutionContext, input: ResolveRoutinePolicyQuestionInput): Promise<boolean>;
  findRoutinePolicyQuestion(context: ExecutionContext, id: string): Promise<RoutinePolicyQuestionTriage | undefined>;
  findOwn(context: ExecutionContext, id: string): Promise<BusinessRequestReceipt | undefined>;
}

function isText(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0 && !/[\u0000-\u001f\u007f]/.test(value);
}

export async function configureBusinessRequestRoute(
  context: ExecutionContext,
  input: unknown,
  repository: BusinessRequestRepository,
): Promise<Result<true>> {
  if (context.principal.kind !== 'user' || !context.principal.permissions.includes('workflow.business_request.route.configure')) {
    return err({ code: 'forbidden' });
  }
  if (!input || typeof input !== 'object') return err({ code: 'invalid_input' });
  const { businessArea, nextStepOwner } = input as Record<string, unknown>;
  if (!isText(businessArea) || !isText(nextStepOwner)) return err({ code: 'invalid_input' });
  const configured = await repository.configureRoute(context, { businessArea: businessArea.trim(), nextStepOwner: nextStepOwner.trim() });
  return configured ? ok(true) : err({ code: 'conflict' });
}

export async function getBusinessRequestRoute(
  context: ExecutionContext,
  input: unknown,
  repository: BusinessRequestRepository,
): Promise<Result<ConfigureBusinessRequestRouteInput>> {
  if (context.principal.kind !== 'user' || !context.principal.permissions.includes('workflow.business_request.route.read')) {
    return err({ code: 'forbidden' });
  }
  const businessArea = input && typeof input === 'object' && 'businessArea' in input ? input.businessArea : undefined;
  if (!isText(businessArea)) return err({ code: 'invalid_input' });
  const route = await repository.findRoute(context, businessArea.trim());
  return route ? ok(route) : err({ code: 'not_found' });
}

export async function submitBusinessRequest(
  context: ExecutionContext,
  input: unknown,
  repository: BusinessRequestRepository,
): Promise<Result<string>> {
  if (context.principal.kind !== 'user' || !context.principal.permissions.includes('workflow.business_request.submit.own')) {
    return err({ code: 'forbidden' });
  }
  if (!input || typeof input !== 'object') return err({ code: 'invalid_input' });
  const { requestReference, businessArea, description, supportingInformation } = input as Record<string, unknown>;
  if (!isText(requestReference) || !isText(businessArea) || !isText(description) || !isText(supportingInformation)) {
    return err({ code: 'invalid_input' });
  }
  const id = await repository.submit(context, {
    requestReference: requestReference.trim(), businessArea: businessArea.trim(),
    description: description.trim(), supportingInformation: supportingInformation.trim(),
  });
  return id ? ok(id) : err({ code: 'conflict' });
}

function isRequestId(value: unknown): value is string {
  return typeof value === 'string' && /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(value);
}

export async function requestBusinessInformation(
  context: ExecutionContext,
  input: unknown,
  repository: BusinessRequestRepository,
): Promise<Result<true>> {
  if (context.principal.kind !== 'user' || !context.principal.permissions.includes(DECIDE_APPROVAL_PERMISSION)) {
    return err({ code: 'forbidden' });
  }
  if (!input || typeof input !== 'object') return err({ code: 'invalid_input' });
  const { requestId, question } = input as Record<string, unknown>;
  if (!isRequestId(requestId) || !isText(question)) return err({ code: 'invalid_input' });
  const requested = await repository.requestInformation(context, { requestId, question: question.trim() });
  return requested ? ok(true) : err({ code: 'conflict' });
}

export async function supplyBusinessInformation(
  context: ExecutionContext,
  input: unknown,
  repository: BusinessRequestRepository,
): Promise<Result<true>> {
  if (context.principal.kind !== 'user' || !context.principal.permissions.includes('workflow.business_request.submit.own')) {
    return err({ code: 'forbidden' });
  }
  if (!input || typeof input !== 'object') return err({ code: 'invalid_input' });
  const { requestId, response } = input as Record<string, unknown>;
  if (!isRequestId(requestId) || !isText(response)) return err({ code: 'invalid_input' });
  const supplied = await repository.supplyInformation(context, { requestId, response: response.trim() });
  return supplied ? ok(true) : err({ code: 'conflict' });
}

export async function recordRestrictedBusinessRequestInformation(
  context: ExecutionContext,
  input: unknown,
  repository: BusinessRequestRepository,
): Promise<Result<true>> {
  if (context.principal.kind !== 'user' || !context.principal.permissions.includes('workflow.business_request.restricted.record')) {
    return err({ code: 'forbidden' });
  }
  if (!input || typeof input !== 'object') return err({ code: 'invalid_input' });
  const { requestId, information } = input as Record<string, unknown>;
  if (!isRequestId(requestId) || !isText(information)) return err({ code: 'invalid_input' });
  const recorded = await repository.recordRestrictedInformation(context, { requestId, information: information.trim() });
  return recorded ? ok(true) : err({ code: 'conflict' });
}

export async function getRoutinePolicyQuestionForTriage(
  context: ExecutionContext,
  input: unknown,
  repository: BusinessRequestRepository,
): Promise<Result<RoutinePolicyQuestionTriage>> {
  if (context.principal.kind !== 'user' || !context.principal.permissions.includes('workflow.routine_policy_question.triage')) {
    return err({ code: 'forbidden' });
  }
  const id = input && typeof input === 'object' && 'requestId' in input ? input.requestId : undefined;
  if (!isRequestId(id)) return err({ code: 'invalid_input' });
  const question = await repository.findRoutinePolicyQuestion(context, id);
  return question ? ok(question) : err({ code: 'not_found' });
}

export async function getOwnBusinessRequest(
  context: ExecutionContext,
  input: unknown,
  repository: BusinessRequestRepository,
): Promise<Result<BusinessRequestReceipt>> {
  if (context.principal.kind !== 'user' || !context.principal.permissions.includes('workflow.business_request.read.own')) {
    return err({ code: 'forbidden' });
  }
  const id = input && typeof input === 'object' && 'requestId' in input ? input.requestId : undefined;
  if (!isRequestId(id)) return err({ code: 'invalid_input' });
  const request = await repository.findOwn(context, id);
  return request ? ok(request) : err({ code: 'not_found' });
}

export async function manageRestrictedBusinessReview(
  context: ExecutionContext,
  input: unknown,
  repository: BusinessRequestRepository,
): Promise<Result<true>> {
  if (context.principal.kind !== 'user' || !context.principal.permissions.includes('workflow.business_request.restricted.manage')) {
    return err({ code: 'forbidden' });
  }
  if (!input || typeof input !== 'object') return err({ code: 'invalid_input' });
  const { requestId, approverPrincipalId, action } = input as Record<string, unknown>;
  if (!isRequestId(requestId) || !isRequestId(approverPrincipalId) || (action !== 'grant' && action !== 'revoke')) {
    return err({ code: 'invalid_input' });
  }
  const changed = await repository.manageRestrictedReview(context, { requestId, approverPrincipalId, action });
  return changed ? ok(true) : err({ code: 'conflict' });
}

export async function getRestrictedBusinessReview(
  context: ExecutionContext,
  input: unknown,
  repository: BusinessRequestRepository,
): Promise<Result<RestrictedBusinessReview>> {
  if (context.principal.kind !== 'user' || !context.principal.permissions.includes(DECIDE_APPROVAL_PERMISSION)) {
    return err({ code: 'forbidden' });
  }
  const requestId = input && typeof input === 'object' && 'requestId' in input ? input.requestId : undefined;
  if (!isRequestId(requestId)) return err({ code: 'invalid_input' });
  const review = await repository.findRestrictedReview(context, requestId);
  return review ? ok(review) : err({ code: 'not_found' });
}

export async function resolveRoutinePolicyQuestion(
  context: ExecutionContext,
  input: unknown,
  repository: BusinessRequestRepository,
): Promise<Result<true>> {
  if (context.principal.kind !== 'user' || !context.principal.permissions.includes('workflow.routine_policy_question.triage')) {
    return err({ code: 'forbidden' });
  }
  if (!input || typeof input !== 'object') return err({ code: 'invalid_input' });
  const { requestId, kind, answer, businessArea } = input as Record<string, unknown>;
  if (!isRequestId(requestId)) return err({ code: 'invalid_input' });
  let resolution: ResolveRoutinePolicyQuestionInput;
  if (kind === 'answer' && isText(answer) && answer.length <= 4000) {
    resolution = { requestId, kind, answer: answer.trim() };
  } else if (kind === 'handoff' && isText(businessArea) && businessArea.trim() !== ROUTINE_POLICY_QUESTION_AREA) {
    resolution = { requestId, kind, businessArea: businessArea.trim() };
  } else {
    return err({ code: 'invalid_input' });
  }
  return await repository.resolveRoutinePolicyQuestion(context, resolution) ? ok(true) : err({ code: 'conflict' });
}
