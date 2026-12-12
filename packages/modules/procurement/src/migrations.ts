import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

export const procurementMigrations = [
  {
    version: '0001-procurement-business-need-requests',
    sql: readFileSync(fileURLToPath(new URL('../migrations/0001-procurement-business-need-requests.sql', import.meta.url)), 'utf8'),
  },
  {
    version: '0002-procurement-unauthorized-commitments',
    sql: readFileSync(fileURLToPath(new URL('../migrations/0002-procurement-unauthorized-commitments.sql', import.meta.url)), 'utf8'),
  },
  {
    version: '0003-procurement-supplier-proposals',
    sql: readFileSync(fileURLToPath(new URL('../migrations/0003-procurement-supplier-proposals.sql', import.meta.url)), 'utf8'),
  },
  {
    version: '0004-procurement-request-approval',
    sql: readFileSync(fileURLToPath(new URL('../migrations/0004-procurement-request-approval.sql', import.meta.url)), 'utf8'),
  },
  {
    version: '0005-procurement-request-clarification',
    sql: readFileSync(fileURLToPath(new URL('../migrations/0005-procurement-request-clarification.sql', import.meta.url)), 'utf8'),
  },
  {
    version: '0006-procurement-delegated-purchase-authority',
    sql: readFileSync(fileURLToPath(new URL('../migrations/0006-procurement-delegated-purchase-authority.sql', import.meta.url)), 'utf8'),
  },
  {
    version: '0007-procurement-supplier-invoice-reviews',
    sql: readFileSync(fileURLToPath(new URL('../migrations/0007-procurement-supplier-invoice-reviews.sql', import.meta.url)), 'utf8'),
  },
  {
    version: '0008-procurement-goods-receipts',
    sql: readFileSync(fileURLToPath(new URL('../migrations/0008-procurement-goods-receipts.sql', import.meta.url)), 'utf8'),
  },
  {
    version: '0009-procurement-disputed-receipts',
    sql: readFileSync(fileURLToPath(new URL('../migrations/0009-procurement-disputed-receipts.sql', import.meta.url)), 'utf8'),
  },
  {
    version: '0010-procurement-stock-count-discrepancies',
    sql: readFileSync(fileURLToPath(new URL('../migrations/0010-procurement-stock-count-discrepancies.sql', import.meta.url)), 'utf8'),
  },
  {
    version: '0011-procurement-receiving-safety-holds',
    sql: readFileSync(fileURLToPath(new URL('../migrations/0011-procurement-receiving-safety-holds.sql', import.meta.url)), 'utf8'),
  },
  {
    version: '0012-procurement-supplier-evaluations',
    sql: readFileSync(fileURLToPath(new URL('../migrations/0012-procurement-supplier-evaluations.sql', import.meta.url)), 'utf8'),
  },
  {
    version: '0013-procurement-supplier-risk-findings',
    sql: readFileSync(fileURLToPath(new URL('../migrations/0013-procurement-supplier-risk-findings.sql', import.meta.url)), 'utf8'),
  },
  {
    version: '0014-procurement-supplier-delivery-failures',
    sql: readFileSync(fileURLToPath(new URL('../migrations/0014-procurement-supplier-delivery-failures.sql', import.meta.url)), 'utf8'),
  },
  {
    version: '0015-procurement-supplier-evidence',
    sql: readFileSync(fileURLToPath(new URL('../migrations/0015-procurement-supplier-evidence.sql', import.meta.url)), 'utf8'),
  },
  {
    version: '0016-procurement-supplier-order-confirmation',
    sql: readFileSync(fileURLToPath(new URL('../migrations/0016-procurement-supplier-order-confirmation.sql', import.meta.url)), 'utf8'),
  },
  {
    version: '0017-procurement-supplier-order-delays',
    sql: readFileSync(fileURLToPath(new URL('../migrations/0017-procurement-supplier-order-delays.sql', import.meta.url)), 'utf8'),
  },
  {
    version: '0018-procurement-delivered-goods-invoices',
    sql: readFileSync(fileURLToPath(new URL('../migrations/0018-procurement-delivered-goods-invoices.sql', import.meta.url)), 'utf8'),
  },
  {
    version: '0019-assigned-business-need-requests',
    sql: readFileSync(fileURLToPath(new URL('../migrations/0019-assigned-business-need-requests.sql', import.meta.url)), 'utf8'),
  },
] as const;
