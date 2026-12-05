CREATE TABLE workforce.employee_retaliation_reports (
  organization_id uuid NOT NULL,
  concern_id uuid NOT NULL,
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  description text NOT NULL CHECK (char_length(btrim(description)) BETWEEN 1 AND 4000),
  received_at timestamptz NOT NULL,
  PRIMARY KEY (organization_id, concern_id, id),
  FOREIGN KEY (organization_id, concern_id)
    REFERENCES workforce.employee_manager_concerns (organization_id, id)
);

ALTER TABLE workforce.employee_retaliation_reports OWNER TO wyatt_owner;
ALTER TABLE workforce.employee_retaliation_reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE workforce.employee_retaliation_reports FORCE ROW LEVEL SECURITY;
CREATE POLICY organization_isolation ON workforce.employee_retaliation_reports
  USING (organization_id = nullif(current_setting('app.organization_id', true), '')::uuid)
  WITH CHECK (organization_id = nullif(current_setting('app.organization_id', true), '')::uuid);

GRANT SELECT, INSERT ON workforce.employee_retaliation_reports TO wyatt_app;
