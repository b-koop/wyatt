CREATE TABLE workforce.employee_concern_assessments (
  organization_id uuid NOT NULL,
  concern_id uuid NOT NULL,
  revision bigint GENERATED ALWAYS AS IDENTITY,
  information_gathered text NOT NULL CHECK (char_length(btrim(information_gathered)) BETWEEN 1 AND 4000),
  remaining_gaps text NOT NULL CHECK (char_length(btrim(remaining_gaps)) BETWEEN 1 AND 4000),
  employee_information_request text CHECK (char_length(btrim(employee_information_request)) BETWEEN 1 AND 2000),
  recorded_by text NOT NULL,
  recorded_at timestamptz NOT NULL,
  PRIMARY KEY (organization_id, concern_id, revision),
  FOREIGN KEY (organization_id, concern_id) REFERENCES workforce.employee_manager_concerns (organization_id, id)
);

ALTER TABLE workforce.employee_concern_assessments OWNER TO wyatt_owner;
ALTER TABLE workforce.employee_concern_assessments ENABLE ROW LEVEL SECURITY;
ALTER TABLE workforce.employee_concern_assessments FORCE ROW LEVEL SECURITY;
CREATE POLICY organization_isolation ON workforce.employee_concern_assessments
  USING (organization_id = nullif(current_setting('app.organization_id', true), '')::uuid)
  WITH CHECK (organization_id = nullif(current_setting('app.organization_id', true), '')::uuid);

GRANT SELECT, INSERT ON workforce.employee_concern_assessments TO wyatt_app;
