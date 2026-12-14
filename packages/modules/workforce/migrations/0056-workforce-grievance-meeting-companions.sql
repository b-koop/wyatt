CREATE TABLE workforce.grievance_meetings (
  organization_id uuid NOT NULL,
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  grievance_id uuid NOT NULL,
  starts_at timestamptz NOT NULL,
  invited_at timestamptz NOT NULL CHECK (invited_at < starts_at),
  policy_reference text NOT NULL,
  companion_name text,
  requested_at timestamptz,
  decision text CHECK (decision IN ('approved', 'declined')),
  response text,
  responded_at timestamptz,
  PRIMARY KEY (organization_id, id),
  FOREIGN KEY (organization_id, grievance_id) REFERENCES workforce.employee_grievances (organization_id, id),
  CHECK ((companion_name IS NULL) = (requested_at IS NULL)),
  CHECK (requested_at >= invited_at AND requested_at < starts_at),
  CHECK ((decision IS NULL) = (responded_at IS NULL) AND (response IS NULL) = (responded_at IS NULL)),
  CHECK (responded_at IS NULL OR (requested_at IS NOT NULL AND responded_at >= requested_at AND responded_at < starts_at))
);

ALTER TABLE workforce.grievance_meetings OWNER TO wyatt_owner;
ALTER TABLE workforce.grievance_meetings ENABLE ROW LEVEL SECURITY;
ALTER TABLE workforce.grievance_meetings FORCE ROW LEVEL SECURITY;
CREATE POLICY organization_isolation ON workforce.grievance_meetings
  USING (organization_id = nullif(current_setting('app.organization_id', true), '')::uuid)
  WITH CHECK (organization_id = nullif(current_setting('app.organization_id', true), '')::uuid);

GRANT SELECT, INSERT ON workforce.grievance_meetings TO wyatt_app;
GRANT UPDATE (companion_name, requested_at, decision, response, responded_at) ON workforce.grievance_meetings TO wyatt_app;
