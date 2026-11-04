import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

export const recruitingMigrations = [
  {
    version: '0001-recruiting-requisitions',
    sql: readFileSync(fileURLToPath(new URL('../migrations/0001-recruiting-requisitions.sql', import.meta.url)), 'utf8'),
  },
  {
    version: '0002-recruiting-vacancies',
    sql: readFileSync(fileURLToPath(new URL('../migrations/0002-recruiting-vacancies.sql', import.meta.url)), 'utf8'),
  },
  {
    version: '0003-recruiting-shortlist-decisions',
    sql: readFileSync(fileURLToPath(new URL('../migrations/0003-recruiting-shortlist-decisions.sql', import.meta.url)), 'utf8'),
  },
  {
    version: '0004-recruiting-assessment-decisions',
    sql: readFileSync(fileURLToPath(new URL('../migrations/0004-recruiting-assessment-decisions.sql', import.meta.url)), 'utf8'),
  },
  {
    version: '0005-recruiting-accommodation-requests',
    sql: readFileSync(fileURLToPath(new URL('../migrations/0005-recruiting-accommodation-requests.sql', import.meta.url)), 'utf8'),
  },
  {
    version: '0006-recruiting-accommodation-assignments',
    sql: readFileSync(fileURLToPath(new URL('../migrations/0006-recruiting-accommodation-assignments.sql', import.meta.url)), 'utf8'),
  },
  {
    version: '0007-recruiting-offers',
    sql: readFileSync(fileURLToPath(new URL('../migrations/0007-recruiting-offers.sql', import.meta.url)), 'utf8'),
  },
  {
    version: '0008-recruiting-offer-ownership',
    sql: readFileSync(fileURLToPath(new URL('../migrations/0008-recruiting-offer-ownership.sql', import.meta.url)), 'utf8'),
  },
] as const;
