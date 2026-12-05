CREATE TABLE workforce.employee_manager_concern_evidence (
  organization_id uuid NOT NULL,
  concern_id uuid NOT NULL,
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  submitted_by text NOT NULL,
  message text NOT NULL CHECK (char_length(btrim(message)) BETWEEN 1 AND 4000),
  received_at timestamptz NOT NULL,
  PRIMARY KEY (organization_id, concern_id, id),
  FOREIGN KEY (organization_id, concern_id)
    REFERENCES workforce.employee_manager_concerns (organization_id, id)
);

ALTER TABLE workforce.employee_manager_concern_evidence OWNER TO wyatt_owner;
ALTER TABLE workforce.employee_manager_concern_evidence ENABLE ROW LEVEL SECURITY;
ALTER TABLE workforce.employee_manager_concern_evidence FORCE ROW LEVEL SECURITY;
CREATE POLICY organization_isolation ON workforce.employee_manager_concern_evidence
  USING (organization_id = nullif(current_setting('app.organization_id', true), '')::uuid)
  WITH CHECK (organization_id = nullif(current_setting('app.organization_id', true), '')::uuid);

GRANT SELECT, INSERT ON workforce.employee_manager_concern_evidence TO wyatt_app;
