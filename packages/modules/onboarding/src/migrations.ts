import { readFileSync } from 'node:fs';

export const onboardingMigrations = [
  {
    version: '0001-contracting-business-identities',
    sql: readFileSync(new URL('../migrations/0001-contracting-business-identities.sql', import.meta.url), 'utf8'),
  },
  {
    version: '0002-contractor-invitations',
    sql: readFileSync(new URL('../migrations/0002-contractor-invitations.sql', import.meta.url), 'utf8'),
  },
  {
    version: '0003-contractor-invitation-token-rotation',
    sql: readFileSync(new URL('../migrations/0003-contractor-invitation-token-rotation.sql', import.meta.url), 'utf8'),
  },
  {
    version: '0004-contractor-invitation-redemption',
    sql: readFileSync(new URL('../migrations/0004-contractor-invitation-redemption.sql', import.meta.url), 'utf8'),
  },
  {
    version: '0005-employee-i9-reviews',
    sql: readFileSync(new URL('../migrations/0005-employee-i9-reviews.sql', import.meta.url), 'utf8'),
  },
  {
    version: '0006-contractor-onboardings',
    sql: readFileSync(new URL('../migrations/0006-contractor-onboardings.sql', import.meta.url), 'utf8'),
  },
  {
    version: '0007-contractor-onboarding-record-identifiers',
    sql: readFileSync(new URL('../migrations/0007-contractor-onboarding-record-identifiers.sql', import.meta.url), 'utf8'),
  },
  {
    version: '0008-employee-onboarding-plans',
    sql: readFileSync(new URL('../migrations/0008-employee-onboarding-plans.sql', import.meta.url), 'utf8'),
  },
  {
    version: '0009-employee-onboarding-start-changes',
    sql: readFileSync(new URL('../migrations/0009-employee-onboarding-start-changes.sql', import.meta.url), 'utf8'),
  },
  {
    version: '0010-employee-onboarding-fulfillment',
    sql: readFileSync(new URL('../migrations/0010-employee-onboarding-fulfillment.sql', import.meta.url), 'utf8'),
  },
  {
    version: '0011-employee-onboarding-progress',
    sql: readFileSync(new URL('../migrations/0011-employee-onboarding-progress.sql', import.meta.url), 'utf8'),
  },
  {
    version: '0012-employee-onboarding-reminders',
    sql: readFileSync(new URL('../migrations/0012-employee-onboarding-reminders.sql', import.meta.url), 'utf8'),
  },
  {
    version: '0013-start-date-reminder-drafts',
    sql: readFileSync(new URL('../migrations/0013-start-date-reminder-drafts.sql', import.meta.url), 'utf8'),
  },
  {
    version: '0014-onboarding-trigger-conditions',
    sql: readFileSync(new URL('../migrations/0014-onboarding-trigger-conditions.sql', import.meta.url), 'utf8'),
  },
  {
    version: '0015-trigger-condition-oversight',
    sql: readFileSync(new URL('../migrations/0015-trigger-condition-oversight.sql', import.meta.url), 'utf8'),
  },
  {
    version: '0016-contractor-onboarding-start-changes',
    sql: readFileSync(new URL('../migrations/0016-contractor-onboarding-start-changes.sql', import.meta.url), 'utf8'),
  },
  {
    version: '0017-employee-evidence',
    sql: readFileSync(new URL('../migrations/0017-employee-evidence.sql', import.meta.url), 'utf8'),
  },
  {
    version: '0018-employee-payroll-information',
    sql: readFileSync(new URL('../migrations/0018-employee-payroll-information.sql', import.meta.url), 'utf8'),
  },
  {
    version: '0019-employee-payroll-information-changes',
    sql: readFileSync(new URL('../migrations/0019-employee-payroll-information-changes.sql', import.meta.url), 'utf8'),
  },
  {
    version: '0020-employee-i9-section-one-submissions',
    sql: readFileSync(new URL('../migrations/0020-employee-i9-section-one-submissions.sql', import.meta.url), 'utf8'),
  },
  {
    version: '0021-employee-onboarding-start-change-reports',
    sql: readFileSync(new URL('../migrations/0021-employee-onboarding-start-change-reports.sql', import.meta.url), 'utf8'),
  },
  {
    version: '0022-employee-onboarding-task-blockers',
    sql: readFileSync(new URL('../migrations/0022-employee-onboarding-task-blockers.sql', import.meta.url), 'utf8'),
  },
  {
    version: '0023-contractor-document-reviews',
    sql: readFileSync(new URL('../migrations/0023-contractor-document-reviews.sql', import.meta.url), 'utf8'),
  },
] as const;
