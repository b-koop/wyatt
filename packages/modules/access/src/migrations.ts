import { readFileSync } from 'node:fs';

export const accessMigrations = [
  {
    version: '0001-contractor-memberships',
    sql: readFileSync(new URL('../migrations/0001-contractor-memberships.sql', import.meta.url), 'utf8'),
  },
] as const;
