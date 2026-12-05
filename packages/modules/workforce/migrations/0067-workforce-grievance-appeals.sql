CREATE TABLE workforce.employee_grievance_appeals (
  organization_id uuid NOT NULL,
  grievance_id uuid NOT NULL,
  grounds text NOT NULL CHECK (char_length(btrim(grounds)) BETWEEN 1 AND 4000),
  new_evidence text CHECK (char_length(btrim(new_evidence)) BETWEEN 1 AND 4000),
  submitted_at timestamptz NOT NULL,
  reviewer_principal_id text,
  assigned_by text,
  assigned_at timestamptz,
  PRIMARY KEY (organization_id, grievance_id),
  FOREIGN KEY (organization_id, grievance_id) REFERENCES workforce.employee_grievance_outcomes (organization_id, grievance_id),
  FOREIGN KEY (organization_id, reviewer_principal_id) REFERENCES workforce.employee_concern_contacts (organization_id, principal_id),
  CHECK ((assigned_at IS NULL) = (reviewer_principal_id IS NULL) AND (assigned_at IS NULL) = (assigned_by IS NULL)),
  CHECK (assigned_at >= submitted_at)
);

ALTER TABLE workforce.employee_grievance_appeals OWNER TO wyatt_owner;
ALTER TABLE workforce.employee_grievance_appeals ENABLE ROW LEVEL SECURITY;
ALTER TABLE workforce.employee_grievance_appeals FORCE ROW LEVEL SECURITY;
CREATE POLICY organization_isolation ON workforce.employee_grievance_appeals
  USING (organization_id = nullif(current_setting('app.organization_id', true), '')::uuid)
  WITH CHECK (organization_id = nullif(current_setting('app.organization_id', true), '')::uuid);

GRANT SELECT, INSERT ON workforce.employee_grievance_appeals TO wyatt_app;
GRANT UPDATE (reviewer_principal_id, assigned_by, assigned_at) ON workforce.employee_grievance_appeals TO wyatt_app;
