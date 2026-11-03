CREATE TABLE workforce.employee_profile_account_links (
  organization_id uuid NOT NULL,
  employee_profile_id uuid NOT NULL,
  employee_principal_id text NOT NULL CHECK (length(trim(employee_principal_id)) > 0),
  linked_by_principal_id text NOT NULL,
  linked_at timestamptz NOT NULL,
  PRIMARY KEY (organization_id, employee_profile_id),
  UNIQUE (organization_id, employee_principal_id),
  FOREIGN KEY (organization_id, employee_profile_id)
    REFERENCES workforce.employee_profiles (organization_id, id)
);

ALTER TABLE workforce.employee_profile_account_links OWNER TO wyatt_owner;
ALTER TABLE workforce.employee_profile_account_links ENABLE ROW LEVEL SECURITY;
ALTER TABLE workforce.employee_profile_account_links FORCE ROW LEVEL SECURITY;

CREATE POLICY organization_isolation ON workforce.employee_profile_account_links
  USING (organization_id = nullif(current_setting('app.organization_id', true), '')::uuid)
  WITH CHECK (organization_id = nullif(current_setting('app.organization_id', true), '')::uuid);

GRANT SELECT, INSERT ON workforce.employee_profile_account_links TO wyatt_app;
