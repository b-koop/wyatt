CREATE TABLE workforce.employee_enrollment_election_corrections (
  organization_id uuid NOT NULL,
  election_id uuid NOT NULL,
  required_information text NOT NULL CHECK (char_length(btrim(required_information)) BETWEEN 1 AND 2000),
  response_deadline date,
  requested_at timestamptz NOT NULL,
  requested_by text NOT NULL,
  PRIMARY KEY (organization_id, election_id),
  FOREIGN KEY (organization_id, election_id)
    REFERENCES workforce.employee_enrollment_elections (organization_id, id) ON DELETE CASCADE,
  CHECK (response_deadline >= (requested_at AT TIME ZONE 'UTC')::date)
);

ALTER TABLE workforce.employee_enrollment_election_corrections OWNER TO wyatt_owner;
ALTER TABLE workforce.employee_enrollment_election_corrections ENABLE ROW LEVEL SECURITY;
ALTER TABLE workforce.employee_enrollment_election_corrections FORCE ROW LEVEL SECURITY;
CREATE POLICY organization_isolation ON workforce.employee_enrollment_election_corrections
  USING (organization_id = nullif(current_setting('app.organization_id', true), '')::uuid)
  WITH CHECK (organization_id = nullif(current_setting('app.organization_id', true), '')::uuid);
GRANT SELECT, INSERT ON workforce.employee_enrollment_election_corrections TO wyatt_app;
