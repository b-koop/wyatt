CREATE TABLE onboarding.employee_onboarding_fulfillment (
  organization_id uuid NOT NULL,
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  employee_principal_id text NOT NULL,
  kind text NOT NULL CHECK (kind IN ('access', 'equipment')),
  item text NOT NULL,
  approval_reference text NOT NULL,
  fulfillment_contact text NOT NULL,
  submitted_at timestamptz NOT NULL,
  submitted_by text NOT NULL,
  PRIMARY KEY (organization_id, id),
  UNIQUE (organization_id, employee_principal_id, kind, item, approval_reference),
  FOREIGN KEY (organization_id, employee_principal_id)
    REFERENCES onboarding.employee_onboarding_plans (organization_id, employee_principal_id) ON DELETE CASCADE
);

ALTER TABLE onboarding.employee_onboarding_fulfillment ENABLE ROW LEVEL SECURITY;
ALTER TABLE onboarding.employee_onboarding_fulfillment FORCE ROW LEVEL SECURITY;
CREATE POLICY employee_onboarding_fulfillment_scope ON onboarding.employee_onboarding_fulfillment
  USING (organization_id = nullif(current_setting('app.organization_id', true), '')::uuid);

GRANT SELECT, INSERT ON onboarding.employee_onboarding_fulfillment TO wyatt_app;
