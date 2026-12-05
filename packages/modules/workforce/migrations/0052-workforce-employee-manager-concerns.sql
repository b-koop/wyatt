CREATE TABLE workforce.employee_concern_contacts (
  organization_id uuid NOT NULL,
  principal_id text NOT NULL,
  contact_name text NOT NULL CHECK (char_length(btrim(contact_name)) BETWEEN 1 AND 200),
  designated_at timestamptz NOT NULL,
  designated_by text NOT NULL,
  PRIMARY KEY (organization_id, principal_id)
);

CREATE TABLE workforce.employee_manager_concerns (
  organization_id uuid NOT NULL,
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  employee_profile_id uuid NOT NULL,
  reporter_principal_id text NOT NULL,
  manager_id text NOT NULL,
  contact_principal_id text NOT NULL,
  concern_text text NOT NULL CHECK (char_length(btrim(concern_text)) BETWEEN 1 AND 4000),
  received_at timestamptz NOT NULL,
  PRIMARY KEY (organization_id, id),
  CHECK (contact_principal_id <> manager_id AND contact_principal_id <> reporter_principal_id),
  FOREIGN KEY (organization_id, employee_profile_id)
    REFERENCES workforce.employee_profiles (organization_id, id),
  FOREIGN KEY (organization_id, contact_principal_id)
    REFERENCES workforce.employee_concern_contacts (organization_id, principal_id)
);

ALTER TABLE workforce.employee_concern_contacts OWNER TO wyatt_owner;
ALTER TABLE workforce.employee_concern_contacts ENABLE ROW LEVEL SECURITY;
ALTER TABLE workforce.employee_concern_contacts FORCE ROW LEVEL SECURITY;
CREATE POLICY organization_isolation ON workforce.employee_concern_contacts
  USING (organization_id = nullif(current_setting('app.organization_id', true), '')::uuid)
  WITH CHECK (organization_id = nullif(current_setting('app.organization_id', true), '')::uuid);

ALTER TABLE workforce.employee_manager_concerns OWNER TO wyatt_owner;
ALTER TABLE workforce.employee_manager_concerns ENABLE ROW LEVEL SECURITY;
ALTER TABLE workforce.employee_manager_concerns FORCE ROW LEVEL SECURITY;
CREATE POLICY organization_isolation ON workforce.employee_manager_concerns
  USING (organization_id = nullif(current_setting('app.organization_id', true), '')::uuid)
  WITH CHECK (organization_id = nullif(current_setting('app.organization_id', true), '')::uuid);

GRANT SELECT, INSERT ON workforce.employee_concern_contacts, workforce.employee_manager_concerns TO wyatt_app;
