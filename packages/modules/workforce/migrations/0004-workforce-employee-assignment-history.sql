CREATE TABLE workforce.employee_assignment_history (
  organization_id uuid NOT NULL,
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  profile_id uuid NOT NULL,
  previous_manager_id text NOT NULL,
  previous_work_location text,
  recorded_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (organization_id, id),
  FOREIGN KEY (organization_id, profile_id)
    REFERENCES workforce.employee_profiles (organization_id, id)
);

ALTER TABLE workforce.employee_assignment_history OWNER TO wyatt_owner;
ALTER TABLE workforce.employee_assignment_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE workforce.employee_assignment_history FORCE ROW LEVEL SECURITY;

CREATE POLICY organization_isolation ON workforce.employee_assignment_history
  USING (organization_id = nullif(current_setting('app.organization_id', true), '')::uuid)
  WITH CHECK (organization_id = nullif(current_setting('app.organization_id', true), '')::uuid);

GRANT SELECT, INSERT ON workforce.employee_assignment_history TO wyatt_app;
GRANT UPDATE (manager_id, work_location) ON workforce.employee_profiles TO wyatt_app;
