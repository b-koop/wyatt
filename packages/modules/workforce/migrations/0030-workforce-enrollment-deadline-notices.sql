CREATE TABLE workforce.employee_enrollment_deadline_notices (
  organization_id uuid NOT NULL,
  enrollment_id uuid NOT NULL,
  contact_path text NOT NULL CHECK (char_length(btrim(contact_path)) BETWEEN 1 AND 2000),
  employer_instructions text NOT NULL CHECK (char_length(btrim(employer_instructions)) BETWEEN 1 AND 2000),
  issued_at timestamptz NOT NULL,
  issued_by text NOT NULL,
  PRIMARY KEY (organization_id, enrollment_id),
  FOREIGN KEY (organization_id, enrollment_id)
    REFERENCES workforce.employee_enrollment_offers (organization_id, id) ON DELETE CASCADE
);

ALTER TABLE workforce.employee_enrollment_deadline_notices OWNER TO wyatt_owner;
ALTER TABLE workforce.employee_enrollment_deadline_notices ENABLE ROW LEVEL SECURITY;
ALTER TABLE workforce.employee_enrollment_deadline_notices FORCE ROW LEVEL SECURITY;
CREATE POLICY organization_isolation ON workforce.employee_enrollment_deadline_notices
  USING (organization_id = nullif(current_setting('app.organization_id', true), '')::uuid)
  WITH CHECK (organization_id = nullif(current_setting('app.organization_id', true), '')::uuid);
GRANT SELECT, INSERT ON workforce.employee_enrollment_deadline_notices TO wyatt_app;
