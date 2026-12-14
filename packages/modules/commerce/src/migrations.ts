import { readFileSync } from 'node:fs';

export const commerceMigrations = [
  {
    version: '0001-customer-orders',
    sql: readFileSync(new URL('../migrations/0001-customer-orders.sql', import.meta.url), 'utf8'),
  },
  {
    version: '0002-order-fulfillment-starts',
    sql: readFileSync(new URL('../migrations/0002-order-fulfillment-starts.sql', import.meta.url), 'utf8'),
  },
  {
    version: '0003-order-capacity-constraints',
    sql: readFileSync(new URL('../migrations/0003-order-capacity-constraints.sql', import.meta.url), 'utf8'),
  },
  {
    version: '0004-failed-delivery-attempts',
    sql: readFileSync(new URL('../migrations/0004-failed-delivery-attempts.sql', import.meta.url), 'utf8'),
  },
  {
    version: '0005-customer-order-change-requests',
    sql: readFileSync(new URL('../migrations/0005-customer-order-change-requests.sql', import.meta.url), 'utf8'),
  },
  {
    version: '0006-approved-order-changes',
    sql: readFileSync(new URL('../migrations/0006-approved-order-changes.sql', import.meta.url), 'utf8'),
  },
  {
    version: '0007-delivery-support-requests',
    sql: readFileSync(new URL('../migrations/0007-delivery-support-requests.sql', import.meta.url), 'utf8'),
  },
  {
    version: '0008-delivery-support-escalations',
    sql: readFileSync(new URL('../migrations/0008-delivery-support-escalations.sql', import.meta.url), 'utf8'),
  },
  {
    version: '0009-delivery-support-closures',
    sql: readFileSync(new URL('../migrations/0009-delivery-support-closures.sql', import.meta.url), 'utf8'),
  },
  {
    version: '0010-offering-reviews',
    sql: readFileSync(new URL('../migrations/0010-offering-reviews.sql', import.meta.url), 'utf8'),
  },
  {
    version: '0011-offering-description-revisions',
    sql: readFileSync(new URL('../migrations/0011-offering-description-revisions.sql', import.meta.url), 'utf8'),
  },
] as const;
