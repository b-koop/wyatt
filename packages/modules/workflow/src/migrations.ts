import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

export const workflowMigrations = [
  {
    version: '0001-workflow-approval-requirements',
    sql: readFileSync(fileURLToPath(new URL('../migrations/0001-workflow-approval-requirements.sql', import.meta.url)), 'utf8'),
  },
  {
    version: '0002-workflow-schema-usage',
    sql: readFileSync(fileURLToPath(new URL('../migrations/0002-workflow-schema-usage.sql', import.meta.url)), 'utf8'),
  },
  {
    version: '0003-workflow-action-check',
    sql: readFileSync(fileURLToPath(new URL('../migrations/0003-workflow-action-check.sql', import.meta.url)), 'utf8'),
  },
  {
    version: '0004-workflow-approval-requests',
    sql: readFileSync(fileURLToPath(new URL('../migrations/0004-workflow-approval-requests.sql', import.meta.url)), 'utf8'),
  },
  {
    version: '0005-workflow-approval-request-idempotency',
    sql: readFileSync(fileURLToPath(new URL('../migrations/0005-workflow-approval-request-idempotency.sql', import.meta.url)), 'utf8'),
  },
  {
    version: '0006-workflow-approval-policies',
    sql: readFileSync(fileURLToPath(new URL('../migrations/0006-workflow-approval-policies.sql', import.meta.url)), 'utf8'),
  },
  {
    version: '0007-workflow-business-requests',
    sql: readFileSync(fileURLToPath(new URL('../migrations/0007-workflow-business-requests.sql', import.meta.url)), 'utf8'),
  },
  {
    version: '0008-workflow-business-request-information',
    sql: readFileSync(fileURLToPath(new URL('../migrations/0008-workflow-business-request-information.sql', import.meta.url)), 'utf8'),
  },
  {
    version: '0009-workflow-restricted-request-information',
    sql: readFileSync(fileURLToPath(new URL('../migrations/0009-workflow-restricted-request-information.sql', import.meta.url)), 'utf8'),
  },
  {
    version: '0010-workflow-restricted-approver-access',
    sql: readFileSync(fileURLToPath(new URL('../migrations/0010-workflow-restricted-approver-access.sql', import.meta.url)), 'utf8'),
  },
  {
    version: '0011-workflow-approved-record-transfers',
    sql: readFileSync(fileURLToPath(new URL('../migrations/0011-workflow-approved-record-transfers.sql', import.meta.url)), 'utf8'),
  },
  {
    version: '0012-workflow-transfer-acknowledgements',
    sql: readFileSync(fileURLToPath(new URL('../migrations/0012-workflow-transfer-acknowledgements.sql', import.meta.url)), 'utf8'),
  },
  {
    version: '0013-workflow-transfer-disposition',
    sql: readFileSync(fileURLToPath(new URL('../migrations/0013-workflow-transfer-disposition.sql', import.meta.url)), 'utf8'),
  },
  {
    version: '0014-workflow-transfer-mismatches',
    sql: readFileSync(fileURLToPath(new URL('../migrations/0014-workflow-transfer-mismatches.sql', import.meta.url)), 'utf8'),
  },
  {
    version: '0015-workflow-transfer-permission-revocations',
    sql: readFileSync(fileURLToPath(new URL('../migrations/0015-workflow-transfer-permission-revocations.sql', import.meta.url)), 'utf8'),
  },
  {
    version: '0016-workflow-transfer-recovery',
    sql: readFileSync(fileURLToPath(new URL('../migrations/0016-workflow-transfer-recovery.sql', import.meta.url)), 'utf8'),
  },
  {
    version: '0017-workflow-routine-policy-resolutions',
    sql: readFileSync(fileURLToPath(new URL('../migrations/0017-workflow-routine-policy-resolutions.sql', import.meta.url)), 'utf8'),
  },
] as const;
