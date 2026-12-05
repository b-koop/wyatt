import { readFileSync } from 'node:fs';

export const projectsMigrations = [
  {
    version: '0001-project-plan-approvals',
    sql: readFileSync(new URL('../migrations/0001-project-plan-approvals.sql', import.meta.url), 'utf8'),
  },
] as const;
