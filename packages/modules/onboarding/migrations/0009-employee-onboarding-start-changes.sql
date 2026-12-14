CREATE TABLE onboarding.employee_onboarding_start_changes (
  organization_id uuid NOT NULL,
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  employee_principal_id text NOT NULL,
  previous_start date NOT NULL,
  previous_change_id uuid,
  revised_start date NOT NULL CHECK (revised_start <> previous_start),
  approval_reference text NOT NULL,
  approved_at timestamptz NOT NULL,
  approved_by text NOT NULL,
  recorded_at timestamptz,
  recorded_by text,
  PRIMARY KEY (organization_id, id),
  UNIQUE (organization_id, employee_principal_id, approval_reference),
  FOREIGN KEY (organization_id, employee_principal_id)
    REFERENCES onboarding.employee_onboarding_plans (organization_id, employee_principal_id) ON DELETE CASCADE,
  CHECK ((recorded_at IS NULL) = (recorded_by IS NULL) AND recorded_at >= approved_at)
);

ALTER TABLE onboarding.employee_onboarding_start_changes ENABLE ROW LEVEL SECURITY;
ALTER TABLE onboarding.employee_onboarding_start_changes FORCE ROW LEVEL SECURITY;
CREATE POLICY employee_onboarding_start_changes_scope ON onboarding.employee_onboarding_start_changes
  USING (organization_id = nullif(current_setting('app.organization_id', true), '')::uuid);

GRANT SELECT, INSERT ON onboarding.employee_onboarding_start_changes TO wyatt_app;
GRANT UPDATE (recorded_at, recorded_by) ON onboarding.employee_onboarding_start_changes TO wyatt_app;
