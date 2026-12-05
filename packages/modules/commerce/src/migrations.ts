import { readFileSync } from 'node:fs';

export const commerceMigrations = [
  {
    version: '0001-customer-orders',
    sql: readFileSync(new URL('../migrations/0001-customer-orders.sql', import.meta.url), 'utf8'),
  },
] as const;
