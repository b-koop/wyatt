CREATE TABLE workforce.employee_grievance_outcomes (
  organization_id uuid NOT NULL,
  grievance_id uuid NOT NULL,
  decision text NOT NULL CHECK (decision IN ('upheld', 'partially_upheld', 'not_upheld')),
  appeal_route text CHECK (char_length(btrim(appeal_route)) BETWEEN 1 AND 2000),
  private_sanction text CHECK (char_length(btrim(private_sanction)) BETWEEN 1 AND 4000),
  decided_by text NOT NULL,
  decided_at timestamptz NOT NULL,
  published_at timestamptz CHECK (published_at >= decided_at),
  PRIMARY KEY (organization_id, grievance_id),
  FOREIGN KEY (organization_id, grievance_id) REFERENCES workforce.employee_grievances (organization_id, id)
);

ALTER TABLE workforce.employee_grievance_outcomes OWNER TO wyatt_owner;
ALTER TABLE workforce.employee_grievance_outcomes ENABLE ROW LEVEL SECURITY;
ALTER TABLE workforce.employee_grievance_outcomes FORCE ROW LEVEL SECURITY;
CREATE POLICY organization_isolation ON workforce.employee_grievance_outcomes
  USING (organization_id = nullif(current_setting('app.organization_id', true), '')::uuid)
  WITH CHECK (organization_id = nullif(current_setting('app.organization_id', true), '')::uuid);

GRANT SELECT, INSERT ON workforce.employee_grievance_outcomes TO wyatt_app;
GRANT UPDATE (published_at) ON workforce.employee_grievance_outcomes TO wyatt_app;
