CREATE TABLE onboarding.employee_onboarding_plans (
  organization_id uuid NOT NULL REFERENCES organization.workspaces (organization_id) ON DELETE CASCADE,
  employee_principal_id text NOT NULL,
  employment_approval_reference text NOT NULL,
  starts_on date NOT NULL,
  required_actions jsonb NOT NULL CHECK (jsonb_typeof(required_actions) = 'array' AND jsonb_array_length(required_actions) > 0),
  prepared_at timestamptz NOT NULL,
  prepared_by text NOT NULL,
  PRIMARY KEY (organization_id, employee_principal_id)
);

ALTER TABLE onboarding.employee_onboarding_plans ENABLE ROW LEVEL SECURITY;
ALTER TABLE onboarding.employee_onboarding_plans FORCE ROW LEVEL SECURITY;
CREATE POLICY employee_onboarding_plans_scope ON onboarding.employee_onboarding_plans
  USING (organization_id = nullif(current_setting('app.organization_id', true), '')::uuid);

GRANT SELECT, INSERT ON onboarding.employee_onboarding_plans TO wyatt_app;
