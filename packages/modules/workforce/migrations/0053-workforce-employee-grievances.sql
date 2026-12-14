CREATE TABLE workforce.employee_grievances (
  organization_id uuid NOT NULL,
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  employee_profile_id uuid NOT NULL,
  reporter_principal_id text NOT NULL,
  contact_principal_id text NOT NULL,
  description text NOT NULL CHECK (char_length(btrim(description)) BETWEEN 1 AND 4000),
  initial_evidence text CHECK (char_length(btrim(initial_evidence)) BETWEEN 1 AND 4000),
  received_at timestamptz NOT NULL,
  PRIMARY KEY (organization_id, id),
  CHECK (contact_principal_id <> reporter_principal_id),
  FOREIGN KEY (organization_id, employee_profile_id)
    REFERENCES workforce.employee_profiles (organization_id, id),
  FOREIGN KEY (organization_id, contact_principal_id)
    REFERENCES workforce.employee_concern_contacts (organization_id, principal_id)
);

ALTER TABLE workforce.employee_grievances OWNER TO wyatt_owner;
ALTER TABLE workforce.employee_grievances ENABLE ROW LEVEL SECURITY;
ALTER TABLE workforce.employee_grievances FORCE ROW LEVEL SECURITY;
CREATE POLICY organization_isolation ON workforce.employee_grievances
  USING (organization_id = nullif(current_setting('app.organization_id', true), '')::uuid)
  WITH CHECK (organization_id = nullif(current_setting('app.organization_id', true), '')::uuid);

GRANT SELECT, INSERT ON workforce.employee_grievances TO wyatt_app;
