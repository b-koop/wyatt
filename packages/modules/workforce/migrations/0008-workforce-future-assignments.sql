CREATE TABLE workforce.future_employee_assignments (
  organization_id uuid NOT NULL,
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  profile_id uuid NOT NULL,
  effective_date date NOT NULL,
  manager_id uuid NOT NULL,
  work_location text NOT NULL,
  recorded_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (organization_id, id),
  FOREIGN KEY (organization_id, profile_id)
    REFERENCES workforce.employee_profiles (organization_id, id)
);

ALTER TABLE workforce.future_employee_assignments OWNER TO wyatt_owner;
ALTER TABLE workforce.future_employee_assignments ENABLE ROW LEVEL SECURITY;
ALTER TABLE workforce.future_employee_assignments FORCE ROW LEVEL SECURITY;

CREATE POLICY organization_isolation ON workforce.future_employee_assignments
  USING (organization_id = nullif(current_setting('app.organization_id', true), '')::uuid)
  WITH CHECK (organization_id = nullif(current_setting('app.organization_id', true), '')::uuid);

GRANT SELECT, INSERT ON workforce.future_employee_assignments TO wyatt_app;
