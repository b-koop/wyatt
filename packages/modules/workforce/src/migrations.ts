import { readFileSync } from 'node:fs';

export const workforceMigrations = [
  {
    version: '0001-workforce',
    sql: readFileSync(new URL('../migrations/0001-workforce.sql', import.meta.url), 'utf8'),
  },
  {
    version: '0002-workforce-employee-profiles',
    sql: readFileSync(new URL('../migrations/0002-workforce-employee-profiles.sql', import.meta.url), 'utf8'),
  },
  {
    version: '0003-workforce-contractor-review',
    sql: readFileSync(new URL('../migrations/0003-workforce-contractor-review.sql', import.meta.url), 'utf8'),
  },
  {
    version: '0004-workforce-employee-assignment-history',
    sql: readFileSync(new URL('../migrations/0004-workforce-employee-assignment-history.sql', import.meta.url), 'utf8'),
  },
  {
    version: '0005-workforce-employee-profile-corrections',
    sql: readFileSync(new URL('../migrations/0005-workforce-employee-profile-corrections.sql', import.meta.url), 'utf8'),
  },
  {
    version: '0006-workforce-retention-reviews',
    sql: readFileSync(new URL('../migrations/0006-workforce-retention-reviews.sql', import.meta.url), 'utf8'),
  },
  {
    version: '0007-workforce-profile-conflicts',
    sql: readFileSync(new URL('../migrations/0007-workforce-profile-conflicts.sql', import.meta.url), 'utf8'),
  },
  {
    version: '0008-workforce-future-assignments',
    sql: readFileSync(new URL('../migrations/0008-workforce-future-assignments.sql', import.meta.url), 'utf8'),
  },
  {
    version: '0009-workforce-future-assignment-manager-text',
    sql: readFileSync(new URL('../migrations/0009-workforce-future-assignment-manager-text.sql', import.meta.url), 'utf8'),
  },
  {
    version: '0010-workforce-employee-profile-account-links',
    sql: readFileSync(new URL('../migrations/0010-workforce-employee-profile-account-links.sql', import.meta.url), 'utf8'),
  },
  {
    version: '0011-workforce-employee-profile-correction-requests',
    sql: readFileSync(new URL('../migrations/0011-workforce-employee-profile-correction-requests.sql', import.meta.url), 'utf8'),
  },
  {
    version: '0012-workforce-employee-profile-correction-decisions',
    sql: readFileSync(new URL('../migrations/0012-workforce-employee-profile-correction-decisions.sql', import.meta.url), 'utf8'),
  },
  {
    version: '0013-workforce-employee-profile-status',
    sql: readFileSync(new URL('../migrations/0013-workforce-employee-profile-status.sql', import.meta.url), 'utf8'),
  },
  {
    version: '0014-workforce-employee-profile-correction-reasons',
    sql: readFileSync(new URL('../migrations/0014-workforce-employee-profile-correction-reasons.sql', import.meta.url), 'utf8'),
  },
  {
    version: '0015-workforce-late-status-change-evidence',
    sql: readFileSync(new URL('../migrations/0015-workforce-late-status-change-evidence.sql', import.meta.url), 'utf8'),
  },
  {
    version: '0016-workforce-contractor-profile-account-links',
    sql: readFileSync(new URL('../migrations/0016-workforce-contractor-profile-account-links.sql', import.meta.url), 'utf8'),
  },
  {
    version: '0017-workforce-contractor-profile-correction-requests',
    sql: readFileSync(new URL('../migrations/0017-workforce-contractor-profile-correction-requests.sql', import.meta.url), 'utf8'),
  },
  {
    version: '0018-workforce-employee-information-requests',
    sql: readFileSync(new URL('../migrations/0018-workforce-employee-information-requests.sql', import.meta.url), 'utf8'),
  },
  {
    version: '0019-workforce-employee-enrollment-offers',
    sql: readFileSync(new URL('../migrations/0019-workforce-employee-enrollment-offers.sql', import.meta.url), 'utf8'),
  },
  {
    version: '0020-workforce-employee-enrollment-elections',
    sql: readFileSync(new URL('../migrations/0020-workforce-employee-enrollment-elections.sql', import.meta.url), 'utf8'),
  },
  {
    version: '0021-workforce-enrollment-late-election-policy',
    sql: readFileSync(new URL('../migrations/0021-workforce-enrollment-late-election-policy.sql', import.meta.url), 'utf8'),
  },
  {
    version: '0022-workforce-enrollment-life-events',
    sql: readFileSync(new URL('../migrations/0022-workforce-enrollment-life-events.sql', import.meta.url), 'utf8'),
  },
  {
    version: '0023-workforce-dependent-eligibility-evidence',
    sql: readFileSync(new URL('../migrations/0023-workforce-dependent-eligibility-evidence.sql', import.meta.url), 'utf8'),
  },
  {
    version: '0024-workforce-enrollment-election-corrections',
    sql: readFileSync(new URL('../migrations/0024-workforce-enrollment-election-corrections.sql', import.meta.url), 'utf8'),
  },
  {
    version: '0025-workforce-retirement-deferrals',
    sql: readFileSync(new URL('../migrations/0025-workforce-retirement-deferrals.sql', import.meta.url), 'utf8'),
  },
  {
    version: '0026-workforce-benefit-deductions',
    sql: readFileSync(new URL('../migrations/0026-workforce-benefit-deductions.sql', import.meta.url), 'utf8'),
  },
  {
    version: '0027-workforce-retirement-deposits',
    sql: readFileSync(new URL('../migrations/0027-workforce-retirement-deposits.sql', import.meta.url), 'utf8'),
  },
  {
    version: '0028-workforce-retirement-contribution-discrepancies',
    sql: readFileSync(new URL('../migrations/0028-workforce-retirement-contribution-discrepancies.sql', import.meta.url), 'utf8'),
  },
  {
    version: '0029-workforce-benefit-eligibility-reviews',
    sql: readFileSync(new URL('../migrations/0029-workforce-benefit-eligibility-reviews.sql', import.meta.url), 'utf8'),
  },
  {
    version: '0030-workforce-enrollment-deadline-notices',
    sql: readFileSync(new URL('../migrations/0030-workforce-enrollment-deadline-notices.sql', import.meta.url), 'utf8'),
  },
  {
    version: '0031-workforce-benefit-election-disputes',
    sql: readFileSync(new URL('../migrations/0031-workforce-benefit-election-disputes.sql', import.meta.url), 'utf8'),
  },
  {
    version: '0032-workforce-employee-agreement-progress',
    sql: readFileSync(new URL('../migrations/0032-workforce-employee-agreement-progress.sql', import.meta.url), 'utf8'),
  },
  {
    version: '0033-workforce-employee-agreement-corrections',
    sql: readFileSync(new URL('../migrations/0033-workforce-employee-agreement-corrections.sql', import.meta.url), 'utf8'),
  },
  {
    version: '0034-workforce-agreement-renewal',
    sql: readFileSync(new URL('../migrations/0034-workforce-agreement-renewal.sql', import.meta.url), 'utf8'),
  },
  {
    version: '0035-workforce-agreement-termination-proposals',
    sql: readFileSync(new URL('../migrations/0035-workforce-agreement-termination-proposals.sql', import.meta.url), 'utf8'),
  },
  {
    version: '0036-workforce-agreement-documents',
    sql: readFileSync(new URL('../migrations/0036-workforce-agreement-documents.sql', import.meta.url), 'utf8'),
  },
  {
    version: '0037-workforce-agreement-retention-schedules',
    sql: readFileSync(new URL('../migrations/0037-workforce-agreement-retention-schedules.sql', import.meta.url), 'utf8'),
  },
  {
    version: '0038-workforce-contractor-agreement-drafts',
    sql: readFileSync(new URL('../migrations/0038-workforce-contractor-agreement-drafts.sql', import.meta.url), 'utf8'),
  },
  {
    version: '0039-workforce-contractor-agreement-publications',
    sql: readFileSync(new URL('../migrations/0039-workforce-contractor-agreement-publications.sql', import.meta.url), 'utf8'),
  },
  {
    version: '0040-workforce-contractor-agreement-amendments',
    sql: readFileSync(new URL('../migrations/0040-workforce-contractor-agreement-amendments.sql', import.meta.url), 'utf8'),
  },
  {
    version: '0041-workforce-contractor-amendment-publications',
    sql: readFileSync(new URL('../migrations/0041-workforce-contractor-amendment-publications.sql', import.meta.url), 'utf8'),
  },
  {
    version: '0042-workforce-contractor-renewal-publications',
    sql: readFileSync(new URL('../migrations/0042-workforce-contractor-renewal-publications.sql', import.meta.url), 'utf8'),
  },
  {
    version: '0043-workforce-contractor-termination-notices',
    sql: readFileSync(new URL('../migrations/0043-workforce-contractor-termination-notices.sql', import.meta.url), 'utf8'),
  },
  {
    version: '0044-workforce-employee-agreement-drafts',
    sql: readFileSync(new URL('../migrations/0044-workforce-employee-agreement-drafts.sql', import.meta.url), 'utf8'),
  },
  {
    version: '0045-workforce-employee-agreement-publications',
    sql: readFileSync(new URL('../migrations/0045-workforce-employee-agreement-publications.sql', import.meta.url), 'utf8'),
  },
  {
    version: '0046-workforce-employee-agreement-signature-requests',
    sql: readFileSync(new URL('../migrations/0046-workforce-employee-agreement-signature-requests.sql', import.meta.url), 'utf8'),
  },
  {
    version: '0047-workforce-employee-agreement-responses',
    sql: readFileSync(new URL('../migrations/0047-workforce-employee-agreement-responses.sql', import.meta.url), 'utf8'),
  },
  {
    version: '0048-workforce-employee-agreement-declines',
    sql: readFileSync(new URL('../migrations/0048-workforce-employee-agreement-declines.sql', import.meta.url), 'utf8'),
  },
  {
    version: '0049-workforce-employee-agreement-signature-failures',
    sql: readFileSync(new URL('../migrations/0049-workforce-employee-agreement-signature-failures.sql', import.meta.url), 'utf8'),
  },
  {
    version: '0050-workforce-employee-agreement-response-deadlines',
    sql: readFileSync(new URL('../migrations/0050-workforce-employee-agreement-response-deadlines.sql', import.meta.url), 'utf8'),
  },
  {
    version: '0051-workforce-employee-agreement-amendments',
    sql: readFileSync(new URL('../migrations/0051-workforce-employee-agreement-amendments.sql', import.meta.url), 'utf8'),
  },
  {
    version: '0052-workforce-employee-manager-concerns',
    sql: readFileSync(new URL('../migrations/0052-workforce-employee-manager-concerns.sql', import.meta.url), 'utf8'),
  },
  {
    version: '0053-workforce-employee-grievances',
    sql: readFileSync(new URL('../migrations/0053-workforce-employee-grievances.sql', import.meta.url), 'utf8'),
  },
  {
    version: '0054-workforce-employee-manager-concern-evidence',
    sql: readFileSync(new URL('../migrations/0054-workforce-employee-manager-concern-evidence.sql', import.meta.url), 'utf8'),
  },
  {
    version: '0055-workforce-employee-retaliation-reports',
    sql: readFileSync(new URL('../migrations/0055-workforce-employee-retaliation-reports.sql', import.meta.url), 'utf8'),
  },
  {
    version: '0056-workforce-grievance-meeting-companions',
    sql: readFileSync(new URL('../migrations/0056-workforce-grievance-meeting-companions.sql', import.meta.url), 'utf8'),
  },
  {
    version: '0057-workforce-accessible-concern-intake',
    sql: readFileSync(new URL('../migrations/0057-workforce-accessible-concern-intake.sql', import.meta.url), 'utf8'),
  },
  {
    version: '0058-workforce-manager-routed-concerns',
    sql: readFileSync(new URL('../migrations/0058-workforce-manager-routed-concerns.sql', import.meta.url), 'utf8'),
  },
  {
    version: '0059-workforce-urgent-safety-escalation',
    sql: readFileSync(new URL('../migrations/0059-workforce-urgent-safety-escalation.sql', import.meta.url), 'utf8'),
  },
  {
    version: '0060-workforce-concern-confidentiality-notice',
    sql: readFileSync(new URL('../migrations/0060-workforce-concern-confidentiality-notice.sql', import.meta.url), 'utf8'),
  },
  {
    version: '0061-workforce-employee-concern-acknowledgements',
    sql: readFileSync(new URL('../migrations/0061-workforce-employee-concern-acknowledgements.sql', import.meta.url), 'utf8'),
  },
  {
    version: '0062-workforce-employee-concern-conflicts',
    sql: readFileSync(new URL('../migrations/0062-workforce-employee-concern-conflicts.sql', import.meta.url), 'utf8'),
  },
  {
    version: '0063-workforce-employee-concern-assessments',
    sql: readFileSync(new URL('../migrations/0063-workforce-employee-concern-assessments.sql', import.meta.url), 'utf8'),
  },
  {
    version: '0064-workforce-case-safety-escalation',
    sql: readFileSync(new URL('../migrations/0064-workforce-case-safety-escalation.sql', import.meta.url), 'utf8'),
  },
  {
    version: '0065-workforce-investigation-updates',
    sql: readFileSync(new URL('../migrations/0065-workforce-investigation-updates.sql', import.meta.url), 'utf8'),
  },
  {
    version: '0066-workforce-grievance-outcomes',
    sql: readFileSync(new URL('../migrations/0066-workforce-grievance-outcomes.sql', import.meta.url), 'utf8'),
  },
  {
    version: '0067-workforce-grievance-appeals',
    sql: readFileSync(new URL('../migrations/0067-workforce-grievance-appeals.sql', import.meta.url), 'utf8'),
  },
  {
    version: '0068-workforce-employee-concern-charge-holds',
    sql: readFileSync(new URL('../migrations/0068-workforce-employee-concern-charge-holds.sql', import.meta.url), 'utf8'),
  },
  {
    version: '0069-workforce-cross-border-work-reviews',
    sql: readFileSync(new URL('../migrations/0069-workforce-cross-border-work-reviews.sql', import.meta.url), 'utf8'),
  },
  {
    version: '0070-workforce-cross-border-reassessments',
    sql: readFileSync(new URL('../migrations/0070-workforce-cross-border-reassessments.sql', import.meta.url), 'utf8'),
  },
  {
    version: '0071-workforce-local-review-handoffs',
    sql: readFileSync(new URL('../migrations/0071-workforce-local-review-handoffs.sql', import.meta.url), 'utf8'),
  },
  {
    version: '0072-workforce-worker-mobility-requests',
    sql: readFileSync(new URL('../migrations/0072-workforce-worker-mobility-requests.sql', import.meta.url), 'utf8'),
  },
  {
    version: '0073-workforce-worker-mobility-followups',
    sql: readFileSync(new URL('../migrations/0073-workforce-worker-mobility-followups.sql', import.meta.url), 'utf8'),
  },
  {
    version: '0074-contractor-detail-requests',
    sql: readFileSync(new URL('../migrations/0074-contractor-detail-requests.sql', import.meta.url), 'utf8'),
  },
  {
    version: '0075-contractor-engagement-evidence',
    sql: readFileSync(new URL('../migrations/0075-contractor-engagement-evidence.sql', import.meta.url), 'utf8'),
  },
  {
    version: '0076-contractor-detail-purpose-questions',
    sql: readFileSync(new URL('../migrations/0076-contractor-detail-purpose-questions.sql', import.meta.url), 'utf8'),
  },
  {
    version: '0077-contractor-evidence-corrections',
    sql: readFileSync(new URL('../migrations/0077-contractor-evidence-corrections.sql', import.meta.url), 'utf8'),
  },
  {
    version: '0078-turnover-definition-disputes',
    sql: readFileSync(new URL('../migrations/0078-turnover-definition-disputes.sql', import.meta.url), 'utf8'),
  },
  {
    version: '0079-aggregate-action-reviews',
    sql: readFileSync(new URL('../migrations/0079-aggregate-action-reviews.sql', import.meta.url), 'utf8'),
  },
  {
    version: '0080-aggregate-decision-review-context',
    sql: readFileSync(new URL('../migrations/0080-aggregate-decision-review-context.sql', import.meta.url), 'utf8'),
  },
  {
    version: '0081-workforce-report-access',
    sql: readFileSync(new URL('../migrations/0081-workforce-report-access.sql', import.meta.url), 'utf8'),
  },
  {
    version: '0082-workforce-analytics-retention',
    sql: readFileSync(new URL('../migrations/0082-workforce-analytics-retention.sql', import.meta.url), 'utf8'),
  },
  {
    version: '0083-solely-automated-decision-assessment',
    sql: readFileSync(new URL('../migrations/0083-solely-automated-decision-assessment.sql', import.meta.url), 'utf8'),
  },
] as const;
