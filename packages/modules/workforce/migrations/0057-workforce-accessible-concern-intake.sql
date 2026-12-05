CREATE TABLE workforce.accessible_concern_reports (
  organization_id uuid NOT NULL,
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  reporter_principal_id text NOT NULL,
  contact_principal_id text NOT NULL,
  message text NOT NULL CHECK (char_length(btrim(message)) BETWEEN 1 AND 4000),
  received_at timestamptz NOT NULL,
  PRIMARY KEY (organization_id, id),
  CHECK (reporter_principal_id <> contact_principal_id),
  FOREIGN KEY (organization_id, contact_principal_id)
    REFERENCES workforce.employee_concern_contacts (organization_id, principal_id)
);

ALTER TABLE workforce.accessible_concern_reports OWNER TO wyatt_owner;
ALTER TABLE workforce.accessible_concern_reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE workforce.accessible_concern_reports FORCE ROW LEVEL SECURITY;
CREATE POLICY organization_isolation ON workforce.accessible_concern_reports
  USING (organization_id = nullif(current_setting('app.organization_id', true), '')::uuid)
  WITH CHECK (organization_id = nullif(current_setting('app.organization_id', true), '')::uuid);

GRANT SELECT, INSERT ON workforce.accessible_concern_reports TO wyatt_app;
