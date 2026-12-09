import { readFileSync } from 'node:fs';

export const projectsMigrations = [
  {
    version: '0001-project-plan-approvals',
    sql: readFileSync(new URL('../migrations/0001-project-plan-approvals.sql', import.meta.url), 'utf8'),
  },
  {
    version: '0002-project-scope-changes',
    sql: readFileSync(new URL('../migrations/0002-project-scope-changes.sql', import.meta.url), 'utf8'),
  },
  {
    version: '0003-project-risks',
    sql: readFileSync(new URL('../migrations/0003-project-risks.sql', import.meta.url), 'utf8'),
  },
  {
    version: '0004-budget-exceptions',
    sql: readFileSync(new URL('../migrations/0004-budget-exceptions.sql', import.meta.url), 'utf8'),
  },
  {
    version: '0005-milestone-progress',
    sql: readFileSync(new URL('../migrations/0005-milestone-progress.sql', import.meta.url), 'utf8'),
  },
  {
    version: '0006-project-closeout',
    sql: readFileSync(new URL('../migrations/0006-project-closeout.sql', import.meta.url), 'utf8'),
  },
  {
    version: '0007-project-assets',
    sql: readFileSync(new URL('../migrations/0007-project-assets.sql', import.meta.url), 'utf8'),
  },
  {
    version: '0008-project-asset-handoffs',
    sql: readFileSync(new URL('../migrations/0008-project-asset-handoffs.sql', import.meta.url), 'utf8'),
  },
  {
    version: '0009-deliverable-acceptance-reviews',
    sql: readFileSync(new URL('../migrations/0009-deliverable-acceptance-reviews.sql', import.meta.url), 'utf8'),
  },
  {
    version: '0010-project-team-capacity',
    sql: readFileSync(new URL('../migrations/0010-project-team-capacity.sql', import.meta.url), 'utf8'),
  },
  {
    version: '0011-project-task-forecast',
    sql: readFileSync(new URL('../migrations/0011-project-task-forecast.sql', import.meta.url), 'utf8'),
  },
  {
    version: '0012-project-task-forecast-history',
    sql: readFileSync(new URL('../migrations/0012-project-task-forecast-history.sql', import.meta.url), 'utf8'),
  },
  {
    version: '0013-project-asset-availability',
    sql: readFileSync(new URL('../migrations/0013-project-asset-availability.sql', import.meta.url), 'utf8'),
  },
] as const;
