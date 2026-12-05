CREATE TABLE onboarding.employee_onboarding_start_change_reports (
  organization_id uuid NOT NULL,
  employee_principal_id text NOT NULL,
  id uuid NOT NULL,
  previous_start date NOT NULL,
  reported_start date NOT NULL CHECK (reported_start <> previous_start),
  received_at timestamptz NOT NULL,
  responsible_principal_id text NOT NULL,
  PRIMARY KEY (organization_id, employee_principal_id, id),
  FOREIGN KEY (organization_id, employee_principal_id)
    REFERENCES onboarding.employee_onboarding_plans (organization_id, employee_principal_id) ON DELETE CASCADE
);
ALTER TABLE onboarding.employee_onboarding_start_change_reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE onboarding.employee_onboarding_start_change_reports FORCE ROW LEVEL SECURITY;
CREATE POLICY employee_onboarding_start_change_reports_scope ON onboarding.employee_onboarding_start_change_reports
  USING (organization_id = nullif(current_setting('app.organization_id', true), '')::uuid);
GRANT SELECT, INSERT ON onboarding.employee_onboarding_start_change_reports TO wyatt_app;
