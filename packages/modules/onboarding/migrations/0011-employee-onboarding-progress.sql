CREATE TABLE onboarding.employee_onboarding_progress (
  organization_id uuid NOT NULL,
  employee_principal_id text NOT NULL,
  action_number integer NOT NULL CHECK (action_number > 0),
  status text NOT NULL CHECK (status IN ('completed', 'outstanding', 'blocked')),
  recorded_at timestamptz NOT NULL,
  recorded_by text NOT NULL,
  PRIMARY KEY (organization_id, employee_principal_id, action_number, recorded_at),
  FOREIGN KEY (organization_id, employee_principal_id)
    REFERENCES onboarding.employee_onboarding_plans (organization_id, employee_principal_id) ON DELETE CASCADE
);

ALTER TABLE onboarding.employee_onboarding_progress ENABLE ROW LEVEL SECURITY;
ALTER TABLE onboarding.employee_onboarding_progress FORCE ROW LEVEL SECURITY;
CREATE POLICY employee_onboarding_progress_scope ON onboarding.employee_onboarding_progress
  USING (organization_id = nullif(current_setting('app.organization_id', true), '')::uuid);

GRANT SELECT, INSERT ON onboarding.employee_onboarding_progress TO wyatt_app;
