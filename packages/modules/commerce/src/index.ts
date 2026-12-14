import type { DatabaseTransaction } from '@wyatt/db';
import type { ExecutionContext } from '@wyatt/kernel';
import { applyApprovedCustomerOrderChange, approveCustomerOrderChange, checkOrderAvailability, confirmCustomerOrder, getAppliedCustomerOrderChange, getConfirmedCustomerOrder, getCustomerOrderChangeForReview, getFailedDeliveryAttempt, getOrderCapacityReview, getOrderForFulfillment, publishOrderOffer, recordFailedDeliveryAttempt, reportOrderCapacityConstraint, requestCustomerOrderChange, startOrderFulfillment } from './application/customer-orders.ts';
import { PostgresCustomerOrdersRepository } from './infrastructure/postgres-customer-orders-repository.ts';

export type { AppliedCustomerOrderChange, CheckOrderAvailabilityInput, ConfirmCustomerOrderInput, ConfirmedCustomerOrder, ConfirmedOrderForFulfillment, CustomerOrder, CustomerOrderChangeReceipt, CustomerOrderChangeReview, FailedDeliveryAttempt, FailedDeliveryAttemptInput, OrderAvailability, OrderCapacityReview, PublishOrderOfferInput, ReportOrderCapacityConstraintInput, RequestCustomerOrderChangeInput } from './application/customer-orders.ts';

import { assignDeliverySupportOwner, closeDeliverySupportRequest, configureDeliverySupportRetention, escalateDeliverySupportRequest, getAssignedDeliverySupportEscalation, getAssignedDeliverySupportRequest, getOwnDeliverySupportResolution, getOwnDeliverySupportStatus, recordDeliverySupportResolution, recordDeliverySupportResponseCommitment, submitDeliverySupportRequest } from './application/delivery-support.ts';
import { PostgresDeliverySupportRepository } from './infrastructure/postgres-delivery-support-repository.ts';

export type {
  AssignDeliverySupportOwnerInput, ConfigureDeliverySupportRetentionInput, DeliverySupportEscalation, DeliverySupportEscalationReceipt, DeliverySupportReceipt,
  DeliverySupportRequest, DeliverySupportResolution, DeliverySupportStatus, RecordDeliverySupportResolutionInput, RecordDeliverySupportResponseCommitmentInput, SubmitDeliverySupportRequestInput,
} from './application/delivery-support.ts';

import { collectOfferingReviewEvidence, getOfferingReview, recordOfferingReviewDecision } from './application/offering-reviews.ts';
import { PostgresOfferingReviewsRepository } from './infrastructure/postgres-offering-reviews-repository.ts';

export type { CollectOfferingReviewEvidenceInput, OfferingReview, RecordOfferingReviewDecisionInput } from './application/offering-reviews.ts';

import { approveOfferingRevision, getOfferingDescriptionVersions, publishApprovedOfferingRevision } from './application/offering-descriptions.ts';
import { PostgresOfferingDescriptionsRepository } from './infrastructure/postgres-offering-descriptions-repository.ts';

export type { ApproveOfferingRevisionInput, OfferingDescriptionVersions } from './application/offering-descriptions.ts';

type UnitOfWork = { transaction: unknown };

export function createCommerceModule() {
  return {
    operations: {
      publishOrderOffer: (context: ExecutionContext, input: unknown, uow: UnitOfWork) =>
        publishOrderOffer(context, input, new PostgresCustomerOrdersRepository(uow.transaction as DatabaseTransaction)),
      checkOrderAvailability: (context: ExecutionContext, input: unknown, uow: UnitOfWork) =>
        checkOrderAvailability(context, input, new PostgresCustomerOrdersRepository(uow.transaction as DatabaseTransaction)),
      confirmCustomerOrder: (context: ExecutionContext, input: unknown, uow: UnitOfWork) =>
        confirmCustomerOrder(context, input, new PostgresCustomerOrdersRepository(uow.transaction as DatabaseTransaction)),
      reportOrderCapacityConstraint: (context: ExecutionContext, input: unknown, uow: UnitOfWork) =>
        reportOrderCapacityConstraint(context, input, new PostgresCustomerOrdersRepository(uow.transaction as DatabaseTransaction)),
      getOrderCapacityReview: (context: ExecutionContext, input: unknown, uow: UnitOfWork) =>
        getOrderCapacityReview(context, input, new PostgresCustomerOrdersRepository(uow.transaction as DatabaseTransaction)),
      startOrderFulfillment: (context: ExecutionContext, input: unknown, uow: UnitOfWork) =>
        startOrderFulfillment(context, input, new PostgresCustomerOrdersRepository(uow.transaction as DatabaseTransaction)),
      getOrderForFulfillment: (context: ExecutionContext, input: unknown, uow: UnitOfWork) =>
        getOrderForFulfillment(context, input, new PostgresCustomerOrdersRepository(uow.transaction as DatabaseTransaction)),
      recordFailedDeliveryAttempt: (context: ExecutionContext, input: unknown, uow: UnitOfWork) =>
        recordFailedDeliveryAttempt(context, input, new PostgresCustomerOrdersRepository(uow.transaction as DatabaseTransaction)),
      getFailedDeliveryAttempt: (context: ExecutionContext, input: unknown, uow: UnitOfWork) =>
        getFailedDeliveryAttempt(context, input, new PostgresCustomerOrdersRepository(uow.transaction as DatabaseTransaction)),
      requestCustomerOrderChange: (context: ExecutionContext, input: unknown, uow: UnitOfWork) =>
        requestCustomerOrderChange(context, input, new PostgresCustomerOrdersRepository(uow.transaction as DatabaseTransaction)),
      getCustomerOrderChangeForReview: (context: ExecutionContext, input: unknown, uow: UnitOfWork) =>
        getCustomerOrderChangeForReview(context, input, new PostgresCustomerOrdersRepository(uow.transaction as DatabaseTransaction)),
      approveCustomerOrderChange: (context: ExecutionContext, input: unknown, uow: UnitOfWork) =>
        approveCustomerOrderChange(context, input, new PostgresCustomerOrdersRepository(uow.transaction as DatabaseTransaction)),
      applyApprovedCustomerOrderChange: (context: ExecutionContext, input: unknown, uow: UnitOfWork) =>
        applyApprovedCustomerOrderChange(context, input, new PostgresCustomerOrdersRepository(uow.transaction as DatabaseTransaction)),
      getAppliedCustomerOrderChange: (context: ExecutionContext, input: unknown, uow: UnitOfWork) =>
        getAppliedCustomerOrderChange(context, input, new PostgresCustomerOrdersRepository(uow.transaction as DatabaseTransaction)),
      assignDeliverySupportOwner: (context: ExecutionContext, input: unknown, uow: UnitOfWork) =>
        assignDeliverySupportOwner(context, input, new PostgresDeliverySupportRepository(uow.transaction as DatabaseTransaction)),
      submitDeliverySupportRequest: (context: ExecutionContext, input: unknown, uow: UnitOfWork) =>
        submitDeliverySupportRequest(context, input, new PostgresDeliverySupportRepository(uow.transaction as DatabaseTransaction)),
      recordDeliverySupportResponseCommitment: (context: ExecutionContext, input: unknown, uow: UnitOfWork) =>
        recordDeliverySupportResponseCommitment(context, input, new PostgresDeliverySupportRepository(uow.transaction as DatabaseTransaction)),
      escalateDeliverySupportRequest: (context: ExecutionContext, input: unknown, uow: UnitOfWork) =>
        escalateDeliverySupportRequest(context, input, new PostgresDeliverySupportRepository(uow.transaction as DatabaseTransaction)),
      getAssignedDeliverySupportEscalation: (context: ExecutionContext, input: unknown, uow: UnitOfWork) =>
        getAssignedDeliverySupportEscalation(context, input, new PostgresDeliverySupportRepository(uow.transaction as DatabaseTransaction)),
      getOwnDeliverySupportStatus: (context: ExecutionContext, input: unknown, uow: UnitOfWork) =>
        getOwnDeliverySupportStatus(context, input, new PostgresDeliverySupportRepository(uow.transaction as DatabaseTransaction)),
      configureDeliverySupportRetention: (context: ExecutionContext, input: unknown, uow: UnitOfWork) =>
        configureDeliverySupportRetention(context, input, new PostgresDeliverySupportRepository(uow.transaction as DatabaseTransaction)),
      recordDeliverySupportResolution: (context: ExecutionContext, input: unknown, uow: UnitOfWork) =>
        recordDeliverySupportResolution(context, input, new PostgresDeliverySupportRepository(uow.transaction as DatabaseTransaction)),
      closeDeliverySupportRequest: (context: ExecutionContext, input: unknown, uow: UnitOfWork) =>
        closeDeliverySupportRequest(context, input, new PostgresDeliverySupportRepository(uow.transaction as DatabaseTransaction)),
      getOwnDeliverySupportResolution: (context: ExecutionContext, input: unknown, uow: UnitOfWork) =>
        getOwnDeliverySupportResolution(context, input, new PostgresDeliverySupportRepository(uow.transaction as DatabaseTransaction)),
      getAssignedDeliverySupportRequest: (context: ExecutionContext, input: unknown, uow: UnitOfWork) =>
        getAssignedDeliverySupportRequest(context, input, new PostgresDeliverySupportRepository(uow.transaction as DatabaseTransaction)),
      collectOfferingReviewEvidence: (context: ExecutionContext, input: unknown, uow: UnitOfWork) =>
        collectOfferingReviewEvidence(context, input, new PostgresOfferingReviewsRepository(uow.transaction as DatabaseTransaction)),
      recordOfferingReviewDecision: (context: ExecutionContext, input: unknown, uow: UnitOfWork) =>
        recordOfferingReviewDecision(context, input, new PostgresOfferingReviewsRepository(uow.transaction as DatabaseTransaction)),
      getOfferingReview: (context: ExecutionContext, input: unknown, uow: UnitOfWork) =>
        getOfferingReview(context, input, new PostgresOfferingReviewsRepository(uow.transaction as DatabaseTransaction)),
      approveOfferingRevision: (context: ExecutionContext, input: unknown, uow: UnitOfWork) =>
        approveOfferingRevision(context, input, new PostgresOfferingDescriptionsRepository(uow.transaction as DatabaseTransaction)),
      publishApprovedOfferingRevision: (context: ExecutionContext, input: unknown, uow: UnitOfWork) =>
        publishApprovedOfferingRevision(context, input, new PostgresOfferingDescriptionsRepository(uow.transaction as DatabaseTransaction)),
      getOfferingDescriptionVersions: (context: ExecutionContext, input: unknown, uow: UnitOfWork) =>
        getOfferingDescriptionVersions(context, input, new PostgresOfferingDescriptionsRepository(uow.transaction as DatabaseTransaction)),
      getConfirmedCustomerOrder: (context: ExecutionContext, input: unknown, uow: UnitOfWork) =>
        getConfirmedCustomerOrder(context, input, new PostgresCustomerOrdersRepository(uow.transaction as DatabaseTransaction)),
    },
  };
}
