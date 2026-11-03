import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

export const talentMigrations = [
  {
    version: '0001-talent-learning-completions',
    sql: readFileSync(fileURLToPath(new URL('../migrations/0001-talent-learning-completions.sql', import.meta.url)), 'utf8'),
  },
] as const;
