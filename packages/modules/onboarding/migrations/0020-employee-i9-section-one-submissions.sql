CREATE TABLE onboarding.employee_i9_section_one_submissions (
  organization_id uuid NOT NULL,
  employee_profile_id uuid NOT NULL,
  employee_principal_id text NOT NULL,
  submission_reference uuid NOT NULL,
  submitted_at timestamptz NOT NULL,
  PRIMARY KEY (organization_id, employee_profile_id),
  FOREIGN KEY (organization_id, employee_profile_id)
    REFERENCES onboarding.employee_i9_reviews (organization_id, employee_profile_id) ON DELETE CASCADE
);
ALTER TABLE onboarding.employee_i9_section_one_submissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE onboarding.employee_i9_section_one_submissions FORCE ROW LEVEL SECURITY;
CREATE POLICY employee_i9_section_one_scope ON onboarding.employee_i9_section_one_submissions
  USING (organization_id = nullif(current_setting('app.organization_id', true), '')::uuid);
GRANT SELECT, INSERT ON onboarding.employee_i9_section_one_submissions TO wyatt_app;
