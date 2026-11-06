CREATE TABLE onboarding.employee_i9_reviews (
  organization_id uuid NOT NULL REFERENCES organization.workspaces(organization_id) ON DELETE CASCADE,
  employee_profile_id uuid NOT NULL,
  form_i9_applies boolean,
  first_work_date date,
  expected_last_work_date date,
  section2_status text NOT NULL CHECK (section2_status IN ('pending', 'complete', 'unknown')),
  section2_completed_at date,
  recorded_by_principal_id text NOT NULL CHECK (length(btrim(recorded_by_principal_id)) > 0),
  recorded_at timestamptz NOT NULL,
  PRIMARY KEY (organization_id, employee_profile_id),
  FOREIGN KEY (organization_id, employee_profile_id)
    REFERENCES workforce.employee_profiles(organization_id, id) ON DELETE CASCADE,
  CHECK (first_work_date IS NULL OR expected_last_work_date IS NULL OR expected_last_work_date >= first_work_date),
  CHECK ((section2_status = 'complete') = (section2_completed_at IS NOT NULL))
);

ALTER TABLE onboarding.employee_i9_reviews OWNER TO wyatt_owner;
ALTER TABLE onboarding.employee_i9_reviews ENABLE ROW LEVEL SECURITY;
ALTER TABLE onboarding.employee_i9_reviews FORCE ROW LEVEL SECURITY;

CREATE POLICY onboarding_employee_i9_reviews_tenant_scope ON onboarding.employee_i9_reviews
  USING (organization_id = NULLIF(current_setting('app.organization_id', true), '')::uuid)
  WITH CHECK (organization_id = NULLIF(current_setting('app.organization_id', true), '')::uuid);

GRANT SELECT, INSERT ON onboarding.employee_i9_reviews TO wyatt_app;
GRANT UPDATE (form_i9_applies, first_work_date, expected_last_work_date, section2_status, section2_completed_at, recorded_by_principal_id, recorded_at)
  ON onboarding.employee_i9_reviews TO wyatt_app;
