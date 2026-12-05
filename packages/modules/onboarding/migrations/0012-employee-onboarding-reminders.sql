CREATE TABLE onboarding.employee_onboarding_reminders (
  organization_id uuid NOT NULL,
  id uuid NOT NULL,
  employee_principal_id text NOT NULL,
  outstanding_actions text[] NOT NULL CHECK (cardinality(outstanding_actions) > 0),
  sent_at timestamptz NOT NULL,
  sent_by text NOT NULL,
  PRIMARY KEY (organization_id, id),
  FOREIGN KEY (organization_id, employee_principal_id)
    REFERENCES onboarding.employee_onboarding_plans (organization_id, employee_principal_id) ON DELETE CASCADE
);

ALTER TABLE onboarding.employee_onboarding_reminders ENABLE ROW LEVEL SECURITY;
ALTER TABLE onboarding.employee_onboarding_reminders FORCE ROW LEVEL SECURITY;
CREATE POLICY employee_onboarding_reminders_scope ON onboarding.employee_onboarding_reminders
  USING (organization_id = nullif(current_setting('app.organization_id', true), '')::uuid);

GRANT SELECT, INSERT ON onboarding.employee_onboarding_reminders TO wyatt_app;
