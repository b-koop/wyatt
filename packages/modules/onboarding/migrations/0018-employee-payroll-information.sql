CREATE TABLE onboarding.employee_payroll_information (
  organization_id uuid NOT NULL,
  employee_principal_id text NOT NULL,
  requested_at timestamptz NOT NULL,
  submission_reference uuid,
  received_at timestamptz,
  PRIMARY KEY (organization_id, employee_principal_id),
  FOREIGN KEY (organization_id, employee_principal_id)
    REFERENCES onboarding.employee_onboarding_plans (organization_id, employee_principal_id) ON DELETE CASCADE,
  CHECK ((submission_reference IS NULL) = (received_at IS NULL) AND received_at >= requested_at)
);
ALTER TABLE onboarding.employee_payroll_information ENABLE ROW LEVEL SECURITY;
ALTER TABLE onboarding.employee_payroll_information FORCE ROW LEVEL SECURITY;
CREATE POLICY employee_payroll_information_scope ON onboarding.employee_payroll_information
  USING (organization_id = nullif(current_setting('app.organization_id', true), '')::uuid);
GRANT SELECT, INSERT ON onboarding.employee_payroll_information TO wyatt_app;
GRANT UPDATE (submission_reference, received_at) ON onboarding.employee_payroll_information TO wyatt_app;
