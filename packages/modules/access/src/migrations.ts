import { readFileSync } from 'node:fs';

export const accessMigrations = [
  {
    version: '0001-contractor-memberships',
    sql: readFileSync(new URL('../migrations/0001-contractor-memberships.sql', import.meta.url), 'utf8'),
  },
  {
    version: '0002-joiner-access-requests',
    sql: readFileSync(new URL('../migrations/0002-joiner-access-requests.sql', import.meta.url), 'utf8'),
  },
  {
    version: '0003-joiner-provisioning-recovery',
    sql: readFileSync(new URL('../migrations/0003-joiner-provisioning-recovery.sql', import.meta.url), 'utf8'),
  },
  {
    version: '0004-mover-access-reconciliation',
    sql: readFileSync(new URL('../migrations/0004-mover-access-reconciliation.sql', import.meta.url), 'utf8'),
  },
  {
    version: '0005-worker-access-separation',
    sql: readFileSync(new URL('../migrations/0005-worker-access-separation.sql', import.meta.url), 'utf8'),
  },
  {
    version: '0006-current-role-access-decisions',
    sql: readFileSync(new URL('../migrations/0006-current-role-access-decisions.sql', import.meta.url), 'utf8'),
  },
  {
    version: '0007-shared-account-groups',
    sql: readFileSync(new URL('../migrations/0007-shared-account-groups.sql', import.meta.url), 'utf8'),
  },
  {
    version: '0008-workplace-device-incidents',
    sql: readFileSync(new URL('../migrations/0008-workplace-device-incidents.sql', import.meta.url), 'utf8'),
  },
  {
    version: '0009-workplace-device-returns',
    sql: readFileSync(new URL('../migrations/0009-workplace-device-returns.sql', import.meta.url), 'utf8'),
  },
  {
    version: '0010-software-access-separation-reviews',
    sql: readFileSync(new URL('../migrations/0010-software-access-separation-reviews.sql', import.meta.url), 'utf8'),
  },
  {
    version: '0011-contractor-engagement-access',
    sql: readFileSync(new URL('../migrations/0011-contractor-engagement-access.sql', import.meta.url), 'utf8'),
  },
  {
    version: '0012-workplace-device-receipts',
    sql: readFileSync(new URL('../migrations/0012-workplace-device-receipts.sql', import.meta.url), 'utf8'),
  },
  {
    version: '0013-contractor-engagement-access-reviews',
    sql: readFileSync(new URL('../migrations/0013-contractor-engagement-access-reviews.sql', import.meta.url), 'utf8'),
  },
  {
    version: '0014-workplace-device-incident-response',
    sql: readFileSync(new URL('../migrations/0014-workplace-device-incident-response.sql', import.meta.url), 'utf8'),
  },
  {
    version: '0015-workplace-device-return-handoffs',
    sql: readFileSync(new URL('../migrations/0015-workplace-device-return-handoffs.sql', import.meta.url), 'utf8'),
  },
  {
    version: '0016-joiner-role-access',
    sql: readFileSync(new URL('../migrations/0016-joiner-role-access.sql', import.meta.url), 'utf8'),
  },
  {
    version: '0017-mover-access-requests',
    sql: readFileSync(new URL('../migrations/0017-mover-access-requests.sql', import.meta.url), 'utf8'),
  },
  {
    version: '0018-workplace-device-handoff-reports',
    sql: readFileSync(new URL('../migrations/0018-workplace-device-handoff-reports.sql', import.meta.url), 'utf8'),
  },
  {
    version: '0019-workplace-device-handoff-evidence',
    sql: readFileSync(new URL('../migrations/0019-workplace-device-handoff-evidence.sql', import.meta.url), 'utf8'),
  },
  {
    version: '0020-workspace-role-events',
    sql: readFileSync(new URL('../migrations/0020-workspace-role-events.sql', import.meta.url), 'utf8'),
  },
  {
    version: '0021-assigned-dashboard-review-roles',
    sql: readFileSync(new URL('../migrations/0021-assigned-dashboard-review-roles.sql', import.meta.url), 'utf8'),
  },
] as const;
