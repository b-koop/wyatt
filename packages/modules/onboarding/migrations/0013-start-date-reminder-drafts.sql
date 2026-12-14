CREATE TABLE onboarding.start_date_reminder_drafts (
  organization_id uuid NOT NULL REFERENCES organization.workspaces (organization_id) ON DELETE CASCADE,
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  days_from_start integer NOT NULL CHECK (days_from_start BETWEEN -365 AND 365),
  message text NOT NULL,
  created_at timestamptz NOT NULL,
  created_by text NOT NULL,
  PRIMARY KEY (organization_id, id)
);

ALTER TABLE onboarding.start_date_reminder_drafts ENABLE ROW LEVEL SECURITY;
ALTER TABLE onboarding.start_date_reminder_drafts FORCE ROW LEVEL SECURITY;
CREATE POLICY start_date_reminder_drafts_scope ON onboarding.start_date_reminder_drafts
  USING (organization_id = nullif(current_setting('app.organization_id', true), '')::uuid);

GRANT SELECT, INSERT ON onboarding.start_date_reminder_drafts TO wyatt_app;
