import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

export const talentMigrations = [
  {
    version: '0001-talent-learning-completions',
    sql: readFileSync(fileURLToPath(new URL('../migrations/0001-talent-learning-completions.sql', import.meta.url)), 'utf8'),
  },
  {
    version: '0002-talent-performance-objectives',
    sql: readFileSync(fileURLToPath(new URL('../migrations/0002-talent-performance-objectives.sql', import.meta.url)), 'utf8'),
  },
  {
    version: '0003-talent-performance-review-responses',
    sql: readFileSync(fileURLToPath(new URL('../migrations/0003-talent-performance-review-responses.sql', import.meta.url)), 'utf8'),
  },
  {
    version: '0004-talent-learning-access-barrier-reports',
    sql: readFileSync(fileURLToPath(new URL('../migrations/0004-talent-learning-access-barrier-reports.sql', import.meta.url)), 'utf8'),
  },
  {
    version: '0005-talent-performance-record-corrections',
    sql: readFileSync(fileURLToPath(new URL('../migrations/0005-talent-performance-record-corrections.sql', import.meta.url)), 'utf8'),
  },
  {
    version: '0006-talent-performance-reviews',
    sql: readFileSync(fileURLToPath(new URL('../migrations/0006-talent-performance-reviews.sql', import.meta.url)), 'utf8'),
  },
  {
    version: '0007-talent-learning-assignments',
    sql: readFileSync(fileURLToPath(new URL('../migrations/0007-talent-learning-assignments.sql', import.meta.url)), 'utf8'),
  },
  {
    version: '0008-talent-qualification-evidence',
    sql: readFileSync(fileURLToPath(new URL('../migrations/0008-talent-qualification-evidence.sql', import.meta.url)), 'utf8'),
  },
  {
    version: '0009-talent-succession-coverage',
    sql: readFileSync(fileURLToPath(new URL('../migrations/0009-talent-succession-coverage.sql', import.meta.url)), 'utf8'),
  },
  {
    version: '0010-talent-performance-feedback',
    sql: readFileSync(fileURLToPath(new URL('../migrations/0010-talent-performance-feedback.sql', import.meta.url)), 'utf8'),
  },
  {
    version: '0011-talent-missed-objective-deadline',
    sql: readFileSync(fileURLToPath(new URL('../migrations/0011-talent-missed-objective-deadline.sql', import.meta.url)), 'utf8'),
  },
] as const;
