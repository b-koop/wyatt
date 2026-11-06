import { readFileSync } from 'node:fs';

export const organizationMigrations = [
  {
    version: '0001-organization',
    sql: readFileSync(new URL('../migrations/0001-organization.sql', import.meta.url), 'utf8'),
  },
  {
    version: '0002-contractor-invitation-expiry',
    sql: readFileSync(new URL('../migrations/0002-contractor-invitation-expiry.sql', import.meta.url), 'utf8'),
  },
] as const;
