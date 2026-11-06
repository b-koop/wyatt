CREATE TABLE workforce.employee_profile_conflicts (
  organization_id uuid NOT NULL,
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  profile_id uuid NOT NULL,
  existing_values jsonb NOT NULL,
  existing_source text NOT NULL CHECK (length(trim(existing_source)) > 0),
  proposed_values jsonb NOT NULL,
  proposed_source text NOT NULL CHECK (length(trim(proposed_source)) > 0),
  recorded_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (organization_id, id),
  FOREIGN KEY (organization_id, profile_id)
    REFERENCES workforce.employee_profiles (organization_id, id)
);

ALTER TABLE workforce.employee_profile_conflicts OWNER TO wyatt_owner;
ALTER TABLE workforce.employee_profile_conflicts ENABLE ROW LEVEL SECURITY;
ALTER TABLE workforce.employee_profile_conflicts FORCE ROW LEVEL SECURITY;

CREATE POLICY organization_isolation ON workforce.employee_profile_conflicts
  USING (organization_id = nullif(current_setting('app.organization_id', true), '')::uuid)
  WITH CHECK (organization_id = nullif(current_setting('app.organization_id', true), '')::uuid);

GRANT SELECT, INSERT ON workforce.employee_profile_conflicts TO wyatt_app;
