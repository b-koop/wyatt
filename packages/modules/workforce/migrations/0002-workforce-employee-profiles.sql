CREATE TABLE workforce.employee_profiles (
  organization_id uuid NOT NULL,
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  person_id text NOT NULL,
  role text NOT NULL,
  manager_id text NOT NULL,
  work_location text,
  engagement_category text NOT NULL,
  occupation text NOT NULL,
  job_title text NOT NULL,
  PRIMARY KEY (organization_id, id)
);

ALTER TABLE workforce.employee_profiles OWNER TO wyatt_owner;
ALTER TABLE workforce.employee_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE workforce.employee_profiles FORCE ROW LEVEL SECURITY;

CREATE POLICY organization_isolation ON workforce.employee_profiles
  USING (organization_id = nullif(current_setting('app.organization_id', true), '')::uuid)
  WITH CHECK (organization_id = nullif(current_setting('app.organization_id', true), '')::uuid);

GRANT SELECT, INSERT ON workforce.employee_profiles TO wyatt_app;
