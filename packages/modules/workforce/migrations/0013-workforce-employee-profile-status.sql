ALTER TABLE workforce.employee_profiles
  ADD COLUMN employment_status text,
  ADD COLUMN employment_status_effective_date date,
  ALTER COLUMN employment_status SET DEFAULT 'active',
  ADD CONSTRAINT employee_profiles_employment_status_check
    CHECK (employment_status IS NULL OR employment_status IN ('active', 'ended')),
  ADD CONSTRAINT employee_profiles_employment_status_date_check
    CHECK (
      (employment_status IS NULL AND employment_status_effective_date IS NULL)
      OR (employment_status = 'active' AND employment_status_effective_date IS NULL)
      OR (employment_status = 'ended' AND employment_status_effective_date IS NOT NULL)
    );

CREATE TABLE workforce.employee_profile_status_history (
  organization_id uuid NOT NULL,
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  profile_id uuid NOT NULL,
  previous_status text NOT NULL CHECK (previous_status = 'active'),
  status text NOT NULL CHECK (status = 'ended'),
  effective_date date NOT NULL,
  recorded_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (organization_id, id),
  FOREIGN KEY (organization_id, profile_id)
    REFERENCES workforce.employee_profiles (organization_id, id)
);

CREATE INDEX employee_profile_status_history_profile_idx
  ON workforce.employee_profile_status_history (organization_id, profile_id, recorded_at, id);

ALTER TABLE workforce.employee_profile_status_history OWNER TO wyatt_owner;
ALTER TABLE workforce.employee_profile_status_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE workforce.employee_profile_status_history FORCE ROW LEVEL SECURITY;

CREATE POLICY organization_isolation ON workforce.employee_profile_status_history
  USING (organization_id = nullif(current_setting('app.organization_id', true), '')::uuid)
  WITH CHECK (organization_id = nullif(current_setting('app.organization_id', true), '')::uuid);

GRANT SELECT, INSERT ON workforce.employee_profile_status_history TO wyatt_app;
GRANT UPDATE (employment_status, employment_status_effective_date)
  ON workforce.employee_profiles TO wyatt_app;
