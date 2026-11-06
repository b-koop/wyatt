CREATE TABLE workforce.employee_profile_correction_requests (
  organization_id uuid NOT NULL,
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  employee_profile_id uuid NOT NULL,
  employee_principal_id text NOT NULL CHECK (length(trim(employee_principal_id)) > 0),
  field text NOT NULL CHECK (field IN ('role', 'workLocation', 'engagementCategory', 'occupation', 'jobTitle')),
  proposed_value text NOT NULL,
  status text NOT NULL DEFAULT 'pending' CHECK (status = 'pending'),
  submitted_at timestamptz NOT NULL,
  PRIMARY KEY (organization_id, id),
  FOREIGN KEY (organization_id, employee_profile_id)
    REFERENCES workforce.employee_profiles (organization_id, id)
);

CREATE INDEX employee_profile_correction_requests_review_order
  ON workforce.employee_profile_correction_requests (organization_id, employee_profile_id, submitted_at, id);

ALTER TABLE workforce.employee_profile_correction_requests OWNER TO wyatt_owner;
ALTER TABLE workforce.employee_profile_correction_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE workforce.employee_profile_correction_requests FORCE ROW LEVEL SECURITY;

CREATE POLICY organization_isolation ON workforce.employee_profile_correction_requests
  USING (organization_id = nullif(current_setting('app.organization_id', true), '')::uuid)
  WITH CHECK (organization_id = nullif(current_setting('app.organization_id', true), '')::uuid);

GRANT SELECT, INSERT ON workforce.employee_profile_correction_requests TO wyatt_app;
