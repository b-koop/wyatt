CREATE TABLE onboarding.employee_onboarding_task_blockers (
  organization_id uuid NOT NULL,
  employee_principal_id text NOT NULL,
  id uuid NOT NULL,
  action_number integer NOT NULL CHECK (action_number BETWEEN 1 AND 50),
  reason text NOT NULL,
  responsible_principal_id text NOT NULL,
  reported_at timestamptz NOT NULL,
  next_step text,
  affects_start boolean,
  responded_at timestamptz,
  PRIMARY KEY (organization_id, employee_principal_id, id),
  FOREIGN KEY (organization_id, employee_principal_id)
    REFERENCES onboarding.employee_onboarding_plans (organization_id, employee_principal_id) ON DELETE CASCADE,
  CHECK ((responded_at IS NULL) = (next_step IS NULL) AND (responded_at IS NULL) = (affects_start IS NULL)),
  CHECK (responded_at >= reported_at)
);
ALTER TABLE onboarding.employee_onboarding_task_blockers ENABLE ROW LEVEL SECURITY;
ALTER TABLE onboarding.employee_onboarding_task_blockers FORCE ROW LEVEL SECURITY;
CREATE POLICY employee_onboarding_task_blockers_scope ON onboarding.employee_onboarding_task_blockers
  USING (organization_id = nullif(current_setting('app.organization_id', true), '')::uuid);
GRANT SELECT, INSERT ON onboarding.employee_onboarding_task_blockers TO wyatt_app;
GRANT UPDATE (next_step, affects_start, responded_at) ON onboarding.employee_onboarding_task_blockers TO wyatt_app;
