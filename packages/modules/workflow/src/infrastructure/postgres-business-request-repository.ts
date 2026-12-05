import { randomUUID } from 'node:crypto';
import { sql } from 'drizzle-orm';
import type { DatabaseTransaction } from '@wyatt/db';
import type { ExecutionContext } from '@wyatt/kernel';
import { BUSINESS_REQUEST_APPROVAL_ACTION, ROUTINE_POLICY_QUESTION_AREA, type ResolveRoutinePolicyQuestionInput, type RoutinePolicyQuestionTriage, type BusinessRequestReceipt, type ConfigureBusinessRequestRouteInput,
  type ManageRestrictedBusinessReviewInput, type RecordRestrictedBusinessRequestInformationInput, type RestrictedBusinessReview, type RequestBusinessInformationInput, type SubmitBusinessRequestInput, type SupplyBusinessInformationInput } from '../contracts.js';
import type { BusinessRequestRepository } from '../application/business-request.js';

export class PostgresBusinessRequestRepository implements BusinessRequestRepository {
  constructor(private readonly transaction: DatabaseTransaction) {}

  async configureRoute(context: ExecutionContext, input: ConfigureBusinessRequestRouteInput): Promise<boolean> {
    const result = await this.transaction.execute(sql`
      INSERT INTO workflow.business_request_routes (organization_id, business_area, next_step_owner, configured_by, configured_at)
      VALUES (${context.organizationId}::uuid, ${input.businessArea}, ${input.nextStepOwner}, ${context.principal.id}, ${context.now})
      ON CONFLICT DO NOTHING
      RETURNING business_area
    `);
    return result.rows.length > 0;
  }

  async findRoute(context: ExecutionContext, businessArea: string) {
    const result = await this.transaction.execute<{ businessArea: string; nextStepOwner: string }>(sql`
      SELECT business_area AS "businessArea", next_step_owner AS "nextStepOwner"
      FROM workflow.business_request_routes
      WHERE organization_id = ${context.organizationId}::uuid AND business_area = ${businessArea}
        AND configured_at <= ${context.now}
    `);
    return result.rows[0];
  }

  async submit(context: ExecutionContext, input: SubmitBusinessRequestInput): Promise<string | undefined> {
    const id = randomUUID();
    const result = await this.transaction.execute(sql`
      INSERT INTO workflow.business_requests
        (organization_id, id, requester_principal_id, request_reference, business_area, description, supporting_information, received_at)
      SELECT organization_id, ${id}::uuid, ${context.principal.id}, ${input.requestReference}, business_area,
        ${input.description}, ${input.supportingInformation}, ${context.now}
      FROM workflow.business_request_routes
      WHERE organization_id = ${context.organizationId}::uuid AND business_area = ${input.businessArea}
      ON CONFLICT DO NOTHING
      RETURNING id
    `);
    return result.rows.length ? id : undefined;
  }

  private async lockPendingApproval(context: ExecutionContext, subjectId: string): Promise<string | undefined> {
    const result = await this.transaction.execute<{ id: string }>(sql`
      SELECT id FROM workflow.approval_policy_requests
      WHERE organization_id = ${context.organizationId}::uuid AND subject_id = ${subjectId}::uuid
        AND action = ${BUSINESS_REQUEST_APPROVAL_ACTION} AND decision IS NULL
      FOR UPDATE
    `);
    return result.rows[0]?.id;
  }

  async requestInformation(context: ExecutionContext, input: RequestBusinessInformationInput): Promise<boolean> {
    const approvalId = await this.lockPendingApproval(context, input.requestId);
    if (!approvalId) return false;
    const result = await this.transaction.execute(sql`
      INSERT INTO workflow.business_request_information
        (organization_id, id, approval_request_id, question, asked_by, asked_at)
      SELECT request.organization_id, ${randomUUID()}::uuid, request.id, ${input.question}, ${context.principal.id}::uuid, ${context.now}
      FROM workflow.approval_policy_requests request
      WHERE request.organization_id = ${context.organizationId}::uuid AND request.id = ${approvalId}::uuid
        AND request.requested_by_principal_id <> ${context.principal.id}::uuid
        AND EXISTS (
          SELECT 1 FROM workflow.approval_policy_assignments assignment
          WHERE assignment.organization_id = request.organization_id AND assignment.request_id = request.id
            AND assignment.approver_principal_id = ${context.principal.id}::uuid AND assignment.actionable
            AND assignment.decision IS NULL
        )
      ON CONFLICT DO NOTHING
      RETURNING id
    `);
    return result.rows.length > 0;
  }

  async supplyInformation(context: ExecutionContext, input: SupplyBusinessInformationInput): Promise<boolean> {
    const approvalId = await this.lockPendingApproval(context, input.requestId);
    if (!approvalId) return false;
    const result = await this.transaction.execute(sql`
      UPDATE workflow.business_request_information information
      SET response = ${input.response}, answered_at = ${context.now}
      FROM workflow.business_requests request
      WHERE information.organization_id = ${context.organizationId}::uuid
        AND information.approval_request_id = ${approvalId}::uuid AND information.answered_at IS NULL
        AND request.organization_id = information.organization_id AND request.id = ${input.requestId}::uuid
        AND request.requester_principal_id = ${context.principal.id}
      RETURNING information.id
    `);
    return result.rows.length > 0;
  }

  async recordRestrictedInformation(context: ExecutionContext, input: RecordRestrictedBusinessRequestInformationInput): Promise<boolean> {
    const result = await this.transaction.execute(sql`
      INSERT INTO workflow.business_request_restricted_information
        (organization_id, request_id, information, recorded_by, recorded_at)
      SELECT organization_id, id, ${input.information}, ${context.principal.id}, ${context.now}
      FROM workflow.business_requests
      WHERE organization_id = ${context.organizationId}::uuid AND id = ${input.requestId}::uuid
      ON CONFLICT DO NOTHING
      RETURNING request_id
    `);
    return result.rows.length > 0;
  }

  async manageRestrictedReview(context: ExecutionContext, input: ManageRestrictedBusinessReviewInput): Promise<boolean> {
    const result = input.action === 'grant' ? await this.transaction.execute(sql`
      INSERT INTO workflow.business_request_restricted_approvers
        (organization_id, request_id, approver_principal_id, granted_by, granted_at)
      SELECT request.organization_id, request.id, ${input.approverPrincipalId}::uuid, ${context.principal.id}, ${context.now}
      FROM workflow.business_requests request
      JOIN workflow.approval_policy_requests approval
        ON approval.organization_id = request.organization_id AND approval.subject_id = request.id
        AND approval.action = ${BUSINESS_REQUEST_APPROVAL_ACTION}
      WHERE request.organization_id = ${context.organizationId}::uuid AND request.id = ${input.requestId}::uuid
        AND approval.decision IS NULL AND EXISTS (
          SELECT 1 FROM workflow.approval_policy_assignments assignment
          WHERE assignment.organization_id = approval.organization_id AND assignment.request_id = approval.id
            AND assignment.approver_principal_id = ${input.approverPrincipalId}::uuid AND assignment.actionable
        )
      ON CONFLICT DO NOTHING
      RETURNING request_id
    `) : await this.transaction.execute(sql`
      UPDATE workflow.business_request_restricted_approvers
      SET revoked_by = ${context.principal.id}, revoked_at = ${context.now}
      WHERE organization_id = ${context.organizationId}::uuid AND request_id = ${input.requestId}::uuid
        AND approver_principal_id = ${input.approverPrincipalId}::uuid AND revoked_at IS NULL
      RETURNING request_id
    `);
    return result.rows.length > 0;
  }

  async findRestrictedReview(context: ExecutionContext, requestId: string): Promise<RestrictedBusinessReview | undefined> {
    const result = await this.transaction.execute<{ information: string | null; contact: string }>(sql`
      SELECT private_info.information, route.next_step_owner AS contact
      FROM workflow.business_requests request
      JOIN workflow.business_request_routes route
        ON route.organization_id = request.organization_id AND route.business_area = request.business_area
      JOIN workflow.approval_policy_requests approval
        ON approval.organization_id = request.organization_id AND approval.subject_id = request.id
        AND approval.action = ${BUSINESS_REQUEST_APPROVAL_ACTION}
      LEFT JOIN workflow.business_request_restricted_approvers access
        ON access.organization_id = request.organization_id AND access.request_id = request.id
        AND access.approver_principal_id = ${context.principal.id}::uuid AND access.revoked_at IS NULL
      LEFT JOIN workflow.business_request_restricted_information private_info
        ON private_info.organization_id = access.organization_id AND private_info.request_id = access.request_id
      WHERE request.organization_id = ${context.organizationId}::uuid AND request.id = ${requestId}::uuid
        AND approval.decision IS NULL AND EXISTS (
          SELECT 1 FROM workflow.approval_policy_assignments assignment
          WHERE assignment.organization_id = approval.organization_id AND assignment.request_id = approval.id
            AND assignment.approver_principal_id = ${context.principal.id}::uuid AND assignment.actionable
        )
    `);
    const row = result.rows[0];
    if (!row) return undefined;
    return row.information
      ? { access: 'available', information: row.information }
      : { access: 'unavailable', message: 'Contact the intake owner to seek authorized review.', contact: row.contact };
  }

  async resolveRoutinePolicyQuestion(context: ExecutionContext, input: ResolveRoutinePolicyQuestionInput) {
    const answer = input.kind === 'answer' ? input.answer : null;
    const handoffArea = input.kind === 'handoff' ? input.businessArea : null;
    const result = await this.transaction.execute(sql`
      INSERT INTO workflow.routine_policy_resolutions
        (organization_id, request_id, answer, handoff_business_area, completed_by, completed_at)
      SELECT request.organization_id, request.id, ${answer}, destination.business_area, ${context.principal.id}, ${context.now}
      FROM workflow.business_requests request
      LEFT JOIN workflow.business_request_routes destination
        ON destination.organization_id = request.organization_id AND destination.business_area = ${handoffArea}
        AND destination.configured_at <= ${context.now}
      WHERE request.organization_id = ${context.organizationId}::uuid AND request.id = ${input.requestId}::uuid
        AND request.business_area = ${ROUTINE_POLICY_QUESTION_AREA} AND request.received_at <= ${context.now}
        AND request.requester_principal_id <> ${context.principal.id}
        AND (${answer}::text IS NOT NULL OR destination.business_area IS NOT NULL)
      ON CONFLICT (organization_id, request_id) DO NOTHING
      RETURNING request_id
    `);
    return result.rows.length > 0;
  }

  async findRoutinePolicyQuestion(context: ExecutionContext, id: string) {
    const result = await this.transaction.execute<Omit<RoutinePolicyQuestionTriage, 'receivedAt'> & { receivedAt: string | Date }>(sql`
      SELECT request.id, request.request_reference AS "requestReference", request.description,
        coalesce(destination.next_step_owner, route.next_step_owner) AS "nextStepOwner", request.received_at AS "receivedAt"
      FROM workflow.business_requests request
      JOIN workflow.business_request_routes route
        ON route.organization_id = request.organization_id AND route.business_area = request.business_area
      LEFT JOIN workflow.routine_policy_resolutions resolution
        ON resolution.organization_id = request.organization_id AND resolution.request_id = request.id
        AND resolution.completed_at <= ${context.now}
      LEFT JOIN workflow.business_request_routes destination
        ON destination.organization_id = resolution.organization_id AND destination.business_area = resolution.handoff_business_area
      WHERE request.organization_id = ${context.organizationId}::uuid AND request.id = ${id}::uuid
        AND request.business_area = ${ROUTINE_POLICY_QUESTION_AREA} AND request.received_at <= ${context.now}
    `);
    const row = result.rows[0];
    return row && { ...row, receivedAt: new Date(row.receivedAt) };
  }

  async findOwn(context: ExecutionContext, id: string): Promise<BusinessRequestReceipt | undefined> {
    const canReadRestricted = context.principal.permissions.includes('workflow.business_request.restricted.read.own');
    const result = await this.transaction.execute<
      Omit<BusinessRequestReceipt, 'status' | 'receivedAt' | 'decision' | 'moreInformationNeeded' | 'informationQuestion'
        | 'accessHelp' | 'restrictedInformation' | 'policyResolution'> & {
      receivedAt: string; approvalId: string | null; decision: 'approved' | 'rejected' | null; question: string | null;
      hasRestrictedInformation: boolean; restrictedInformation: string | null;
      policyAnswer: string | null; handoffArea: string | null; handoffContact: string | null; policyCompletedAt: Date | string | null;
    }>(sql`
      SELECT request.id, request.request_reference AS "requestReference", request.business_area AS "businessArea",
        request.description, request.supporting_information AS "supportingInformation",
        coalesce(destination.next_step_owner, route.next_step_owner) AS "nextStepOwner", request.received_at AS "receivedAt",
        resolution.answer AS "policyAnswer", resolution.handoff_business_area AS "handoffArea",
        destination.next_step_owner AS "handoffContact", resolution.completed_at AS "policyCompletedAt",
        approval.id AS "approvalId", approval.decision, information.question, restricted.information AS "restrictedInformation",
        EXISTS (
          SELECT 1 FROM workflow.business_request_restricted_information private_information
          WHERE private_information.organization_id = request.organization_id AND private_information.request_id = request.id
        ) AS "hasRestrictedInformation"
      FROM workflow.business_requests request
      JOIN workflow.business_request_routes route
        ON route.organization_id = request.organization_id AND route.business_area = request.business_area
      LEFT JOIN workflow.routine_policy_resolutions resolution
        ON resolution.organization_id = request.organization_id AND resolution.request_id = request.id
        AND resolution.completed_at <= ${context.now}
      LEFT JOIN workflow.business_request_routes destination
        ON destination.organization_id = resolution.organization_id AND destination.business_area = resolution.handoff_business_area
      LEFT JOIN workflow.approval_policy_requests approval
        ON approval.organization_id = request.organization_id AND approval.subject_id = request.id
        AND approval.action = ${BUSINESS_REQUEST_APPROVAL_ACTION}
      LEFT JOIN workflow.business_request_information information
        ON information.organization_id = approval.organization_id AND information.approval_request_id = approval.id
        AND information.answered_at IS NULL
      LEFT JOIN workflow.business_request_restricted_information restricted
        ON restricted.organization_id = request.organization_id AND restricted.request_id = request.id AND ${canReadRestricted}
      WHERE request.organization_id = ${context.organizationId}::uuid AND request.id = ${id}::uuid
        AND request.requester_principal_id = ${context.principal.id}
    `);
    const row = result.rows[0];
    if (!row) return undefined;
    const { approvalId, decision, question, receivedAt, hasRestrictedInformation, restrictedInformation, policyAnswer, handoffArea, handoffContact, policyCompletedAt, ...receipt } = row;
    return {
      ...receipt,
      receivedAt: new Date(receivedAt),
      status: policyCompletedAt || decision ? 'completed' : approvalId ? 'awaiting_decision' : 'received',
      ...(policyCompletedAt && policyAnswer !== null ? {
        policyResolution: { kind: 'answer', answer: policyAnswer, completedAt: new Date(policyCompletedAt) } as const,
      } : {}),
      ...(policyCompletedAt && handoffArea && handoffContact ? {
        policyResolution: { kind: 'handoff', businessArea: handoffArea, contact: handoffContact, completedAt: new Date(policyCompletedAt) } as const,
      } : {}),
      ...(approvalId ? { moreInformationNeeded: question !== null } : {}),
      ...(question ? { informationQuestion: question } : {}),
      ...(decision ? { decision } : {}),
      ...(restrictedInformation ? { restrictedInformation } : {}),
      ...(hasRestrictedInformation && !canReadRestricted ? {
        accessHelp: {
          code: 'supporting_information_restricted',
          message: 'Contact the intake owner for help or to ask about access.',
          contact: receipt.nextStepOwner,
        },
      } : {}),
    };
  }
}
