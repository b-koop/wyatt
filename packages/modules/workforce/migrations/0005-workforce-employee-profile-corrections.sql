CREATE TABLE workforce.employee_profile_corrections (
  organization_id uuid NOT NULL,
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  profile_id uuid NOT NULL,
  decision_date date NOT NULL,
  previous_profile jsonb NOT NULL,
  corrected_profile jsonb NOT NULL,
  recorded_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (organization_id, id),
  FOREIGN KEY (organization_id, profile_id)
    REFERENCES workforce.employee_profiles (organization_id, id)
);

ALTER TABLE workforce.employee_profile_corrections OWNER TO wyatt_owner;
ALTER TABLE workforce.employee_profile_corrections ENABLE ROW LEVEL SECURITY;
ALTER TABLE workforce.employee_profile_corrections FORCE ROW LEVEL SECURITY;

CREATE POLICY organization_isolation ON workforce.employee_profile_corrections
  USING (organization_id = nullif(current_setting('app.organization_id', true), '')::uuid)
  WITH CHECK (organization_id = nullif(current_setting('app.organization_id', true), '')::uuid);

GRANT SELECT, INSERT ON workforce.employee_profile_corrections TO wyatt_app;
GRANT UPDATE (person_id, role, manager_id, work_location, engagement_category, occupation, job_title)
  ON workforce.employee_profiles TO wyatt_app;
