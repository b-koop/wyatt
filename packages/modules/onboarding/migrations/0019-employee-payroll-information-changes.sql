CREATE TABLE onboarding.employee_payroll_information_changes (
  organization_id uuid NOT NULL,
  employee_principal_id text NOT NULL,
  submission_reference uuid NOT NULL,
  received_at timestamptz NOT NULL,
  PRIMARY KEY (organization_id, employee_principal_id, submission_reference),
  FOREIGN KEY (organization_id, employee_principal_id)
    REFERENCES onboarding.employee_payroll_information (organization_id, employee_principal_id) ON DELETE CASCADE
);
ALTER TABLE onboarding.employee_payroll_information_changes ENABLE ROW LEVEL SECURITY;
ALTER TABLE onboarding.employee_payroll_information_changes FORCE ROW LEVEL SECURITY;
CREATE POLICY employee_payroll_information_changes_scope ON onboarding.employee_payroll_information_changes
  USING (organization_id = nullif(current_setting('app.organization_id', true), '')::uuid);
GRANT SELECT, INSERT ON onboarding.employee_payroll_information_changes TO wyatt_app;
