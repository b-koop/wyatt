ALTER TABLE workforce.employee_enrollment_offers
  ADD COLUMN life_event_rules jsonb CHECK (jsonb_typeof(life_event_rules) = 'array');

CREATE TABLE workforce.employee_enrollment_life_events (
  organization_id uuid NOT NULL,
  enrollment_id uuid NOT NULL,
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  event_code text NOT NULL,
  occurred_on date NOT NULL,
  reporting_deadline date NOT NULL CHECK (reporting_deadline >= occurred_on),
  evidence_requirements text[] NOT NULL,
  reported_at timestamptz NOT NULL,
  PRIMARY KEY (organization_id, id),
  UNIQUE (organization_id, enrollment_id, event_code, occurred_on),
  FOREIGN KEY (organization_id, enrollment_id)
    REFERENCES workforce.employee_enrollment_offers (organization_id, id) ON DELETE CASCADE
);

ALTER TABLE workforce.employee_enrollment_life_events OWNER TO wyatt_owner;
ALTER TABLE workforce.employee_enrollment_life_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE workforce.employee_enrollment_life_events FORCE ROW LEVEL SECURITY;
CREATE POLICY organization_isolation ON workforce.employee_enrollment_life_events
  USING (organization_id = nullif(current_setting('app.organization_id', true), '')::uuid)
  WITH CHECK (organization_id = nullif(current_setting('app.organization_id', true), '')::uuid);
GRANT SELECT, INSERT ON workforce.employee_enrollment_life_events TO wyatt_app;
