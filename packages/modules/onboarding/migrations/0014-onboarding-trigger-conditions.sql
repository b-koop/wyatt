CREATE TABLE onboarding.trigger_conditions (
  organization_id uuid NOT NULL REFERENCES organization.workspaces (organization_id) ON DELETE CASCADE,
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  worker_field text NOT NULL CHECK (worker_field IN ('start_date', 'role', 'work_location')),
  configured_at timestamptz NOT NULL,
  configured_by text NOT NULL,
  PRIMARY KEY (organization_id, id)
);

ALTER TABLE onboarding.trigger_conditions ENABLE ROW LEVEL SECURITY;
ALTER TABLE onboarding.trigger_conditions FORCE ROW LEVEL SECURITY;
CREATE POLICY trigger_conditions_scope ON onboarding.trigger_conditions
  USING (organization_id = nullif(current_setting('app.organization_id', true), '')::uuid);

GRANT SELECT, INSERT ON onboarding.trigger_conditions TO wyatt_app;
