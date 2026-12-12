import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

export const timekeepingMigrations = [
  {
    version: '0001-timekeeping-worked-shifts',
    sql: readFileSync(fileURLToPath(new URL('../migrations/0001-timekeeping-worked-shifts.sql', import.meta.url)), 'utf8'),
  },
  {
    version: '0002-published-shifts',
    sql: readFileSync(fileURLToPath(new URL('../migrations/0002-published-shifts.sql', import.meta.url)), 'utf8'),
  },
  {
    version: '0003-publish-schedules',
    sql: readFileSync(fileURLToPath(new URL('../migrations/0003-publish-schedules.sql', import.meta.url)), 'utf8'),
  },
  {
    version: '0004-worked-shift-correction-history',
    sql: readFileSync(fileURLToPath(new URL('../migrations/0004-worked-shift-correction-history.sql', import.meta.url)), 'utf8'),
  },
  {
    version: '0005-time-record-exception-notes',
    sql: readFileSync(fileURLToPath(new URL('../migrations/0005-time-record-exception-notes.sql', import.meta.url)), 'utf8'),
  },
  {
    version: '0006-duplicate-punch-exception-notes',
    sql: readFileSync(fileURLToPath(new URL('../migrations/0006-duplicate-punch-exception-notes.sql', import.meta.url)), 'utf8'),
  },
  {
    version: '0007-documentation-only-exception-categories',
    sql: readFileSync(fileURLToPath(new URL('../migrations/0007-documentation-only-exception-categories.sql', import.meta.url)), 'utf8'),
  },
  {
    version: '0008-worked-shift-review',
    sql: readFileSync(fileURLToPath(new URL('../migrations/0008-worked-shift-review.sql', import.meta.url)), 'utf8'),
  },
  {
    version: '0009-timekeeping-worked-shift-approval-routes',
    sql: readFileSync(fileURLToPath(new URL('../migrations/0009-timekeeping-worked-shift-approval-routes.sql', import.meta.url)), 'utf8'),
  },
  {
    version: '0010-timekeeping-time-away-requests',
    sql: readFileSync(fileURLToPath(new URL('../migrations/0010-timekeeping-time-away-requests.sql', import.meta.url)), 'utf8'),
  },
  {
    version: '0011-timekeeping-time-away-decisions',
    sql: readFileSync(fileURLToPath(new URL('../migrations/0011-timekeeping-time-away-decisions.sql', import.meta.url)), 'utf8'),
  },
  {
    version: '0012-timekeeping-public-holidays',
    sql: readFileSync(fileURLToPath(new URL('../migrations/0012-timekeeping-public-holidays.sql', import.meta.url)), 'utf8'),
  },
  {
    version: '0013-timekeeping-shift-display-policies',
    sql: readFileSync(fileURLToPath(new URL('../migrations/0013-timekeeping-shift-display-policies.sql', import.meta.url)), 'utf8'),
  },
  {
    version: '0014-timekeeping-payroll-time-reconciliations',
    sql: readFileSync(fileURLToPath(new URL('../migrations/0014-timekeeping-payroll-time-reconciliations.sql', import.meta.url)), 'utf8'),
  },
  {
    version: '0015-timekeeping-contractor-time',
    sql: readFileSync(fileURLToPath(new URL('../migrations/0015-timekeeping-contractor-time.sql', import.meta.url)), 'utf8'),
  },
  {
    version: '0016-timekeeping-contractor-time-reviews',
    sql: readFileSync(fileURLToPath(new URL('../migrations/0016-timekeeping-contractor-time-reviews.sql', import.meta.url)), 'utf8'),
  },
  {
    version: '0017-assigned-time-away-decisions',
    sql: readFileSync(fileURLToPath(new URL('../migrations/0017-assigned-time-away-decisions.sql', import.meta.url)), 'utf8'),
  },
];
