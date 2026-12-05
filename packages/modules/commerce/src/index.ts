import type { DatabaseTransaction } from '@wyatt/db';
import type { ExecutionContext } from '@wyatt/kernel';
import { confirmCustomerOrder, getConfirmedCustomerOrder, getFailedDeliveryAttempt, getOrderCapacityReview, getOrderForFulfillment, publishOrderOffer, recordFailedDeliveryAttempt, reportOrderCapacityConstraint, startOrderFulfillment } from './application/customer-orders.ts';
import { PostgresCustomerOrdersRepository } from './infrastructure/postgres-customer-orders-repository.ts';

export type { ConfirmCustomerOrderInput, ConfirmedCustomerOrder, ConfirmedOrderForFulfillment, CustomerOrder, FailedDeliveryAttempt, FailedDeliveryAttemptInput, OrderCapacityReview, PublishOrderOfferInput, ReportOrderCapacityConstraintInput } from './application/customer-orders.ts';

type UnitOfWork = { transaction: unknown };

export function createCommerceModule() {
  return {
    operations: {
      publishOrderOffer: (context: ExecutionContext, input: unknown, uow: UnitOfWork) =>
        publishOrderOffer(context, input, new PostgresCustomerOrdersRepository(uow.transaction as DatabaseTransaction)),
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
      getConfirmedCustomerOrder: (context: ExecutionContext, input: unknown, uow: UnitOfWork) =>
        getConfirmedCustomerOrder(context, input, new PostgresCustomerOrdersRepository(uow.transaction as DatabaseTransaction)),
    },
  };
}
