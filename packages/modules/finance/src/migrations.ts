import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

export const financeMigrations = [
  {
    version: '0001-finance-expense-claims',
    sql: readFileSync(fileURLToPath(new URL('../migrations/0001-finance-expense-claims.sql', import.meta.url)), 'utf8'),
  },
  {
    version: '0002-finance-missing-receipt-explanation',
    sql: readFileSync(fileURLToPath(new URL('../migrations/0002-finance-missing-receipt-explanation.sql', import.meta.url)), 'utf8'),
  },
  {
    version: '0003-finance-possible-duplicate-flag',
    sql: readFileSync(fileURLToPath(new URL('../migrations/0003-finance-possible-duplicate-flag.sql', import.meta.url)), 'utf8'),
  },
  {
    version: '0004-finance-expense-claim-history',
    sql: readFileSync(fileURLToPath(new URL('../migrations/0004-finance-expense-claim-history.sql', import.meta.url)), 'utf8'),
  },
  {
    version: '0005-finance-expense-claim-corrections',
    sql: readFileSync(fileURLToPath(new URL('../migrations/0005-finance-expense-claim-corrections.sql', import.meta.url)), 'utf8'),
  },
  {
    version: '0006-finance-expense-claim-workflow-decisions',
    sql: readFileSync(fileURLToPath(new URL('../migrations/0006-finance-expense-claim-workflow-decisions.sql', import.meta.url)), 'utf8'),
  },
  {
    version: '0007-finance-contractor-invoices',
    sql: readFileSync(fileURLToPath(new URL('../migrations/0007-finance-contractor-invoices.sql', import.meta.url)), 'utf8'),
  },
  {
    version: '0008-finance-contractor-invoice-corrections',
    sql: readFileSync(fileURLToPath(new URL('../migrations/0008-finance-contractor-invoice-corrections.sql', import.meta.url)), 'utf8'),
  },
  {
    version: '0009-finance-contractor-invoice-payment',
    sql: readFileSync(fileURLToPath(new URL('../migrations/0009-finance-contractor-invoice-payment.sql', import.meta.url)), 'utf8'),
  },
  {
    version: '0010-finance-reimbursement-payment-rejections',
    sql: readFileSync(fileURLToPath(new URL('../migrations/0010-finance-reimbursement-payment-rejections.sql', import.meta.url)), 'utf8'),
  },
  {
    version: '0011-finance-supplier-invoice-accounting',
    sql: readFileSync(fileURLToPath(new URL('../migrations/0011-finance-supplier-invoice-accounting.sql', import.meta.url)), 'utf8'),
  },
  {
    version: '0012-finance-payment-reconciliation',
    sql: readFileSync(fileURLToPath(new URL('../migrations/0012-finance-payment-reconciliation.sql', import.meta.url)), 'utf8'),
  },
  {
    version: '0013-finance-accounting-corrections',
    sql: readFileSync(fileURLToPath(new URL('../migrations/0013-finance-accounting-corrections.sql', import.meta.url)), 'utf8'),
  },
  {
    version: '0014-finance-work-assets',
    sql: readFileSync(fileURLToPath(new URL('../migrations/0014-finance-work-assets.sql', import.meta.url)), 'utf8'),
  },
  {
    version: '0015-contractor-commercial-terms',
    sql: readFileSync(fileURLToPath(new URL('../migrations/0015-contractor-commercial-terms.sql', import.meta.url)), 'utf8'),
  },
  {
    version: '0016-payroll-result-reviews',
    sql: readFileSync(fileURLToPath(new URL('../migrations/0016-payroll-result-reviews.sql', import.meta.url)), 'utf8'),
  },
  {
    version: '0017-payroll-payment-observations',
    sql: readFileSync(fileURLToPath(new URL('../migrations/0017-payroll-payment-observations.sql', import.meta.url)), 'utf8'),
  },
  {
    version: '0018-us-wage-statement-corrections',
    sql: readFileSync(fileURLToPath(new URL('../migrations/0018-us-wage-statement-corrections.sql', import.meta.url)), 'utf8'),
  },
  {
    version: '0019-employee-pay-statements',
    sql: readFileSync(fileURLToPath(new URL('../migrations/0019-employee-pay-statements.sql', import.meta.url)), 'utf8'),
  },
  {
    version: '0020-us-wage-statement-delivery',
    sql: readFileSync(fileURLToPath(new URL('../migrations/0020-us-wage-statement-delivery.sql', import.meta.url)), 'utf8'),
  },
  {
    version: '0021-us-wage-statement-issues',
    sql: readFileSync(fileURLToPath(new URL('../migrations/0021-us-wage-statement-issues.sql', import.meta.url)), 'utf8'),
  },
  {
    version: '0022-delivery-billing-handoffs',
    sql: readFileSync(fileURLToPath(new URL('../migrations/0022-delivery-billing-handoffs.sql', import.meta.url)), 'utf8'),
  },
  {
    version: '0023-customer-billing-disputes',
    sql: readFileSync(fileURLToPath(new URL('../migrations/0023-customer-billing-disputes.sql', import.meta.url)), 'utf8'),
  },
] as const;
