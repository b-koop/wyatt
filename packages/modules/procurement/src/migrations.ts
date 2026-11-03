import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

export const procurementMigrations = [
  {
    version: '0001-procurement-business-need-requests',
    sql: readFileSync(fileURLToPath(new URL('../migrations/0001-procurement-business-need-requests.sql', import.meta.url)), 'utf8'),
  },
] as const;
