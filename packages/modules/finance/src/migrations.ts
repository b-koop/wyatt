import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

export const financeMigrations = [
  {
    version: '0001-finance-expense-claims',
    sql: readFileSync(fileURLToPath(new URL('../migrations/0001-finance-expense-claims.sql', import.meta.url)), 'utf8'),
  },
] as const;
