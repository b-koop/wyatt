CREATE TABLE workforce.employee_concern_investigation_updates (
  organization_id uuid NOT NULL,
  concern_id uuid NOT NULL,
  expected_update_at timestamptz NOT NULL,
  previous_expected_update_at timestamptz,
  delay_reason text CHECK (char_length(btrim(delay_reason)) BETWEEN 1 AND 2000),
  recorded_by text NOT NULL,
  recorded_at timestamptz NOT NULL,
  PRIMARY KEY (organization_id, concern_id, expected_update_at),
  FOREIGN KEY (organization_id, concern_id) REFERENCES workforce.employee_manager_concerns (organization_id, id),
  CHECK ((delay_reason IS NULL) = (previous_expected_update_at IS NULL)),
  CHECK (expected_update_at > recorded_at AND expected_update_at > previous_expected_update_at)
);

ALTER TABLE workforce.employee_concern_investigation_updates OWNER TO wyatt_owner;
ALTER TABLE workforce.employee_concern_investigation_updates ENABLE ROW LEVEL SECURITY;
ALTER TABLE workforce.employee_concern_investigation_updates FORCE ROW LEVEL SECURITY;
CREATE POLICY organization_isolation ON workforce.employee_concern_investigation_updates
  USING (organization_id = nullif(current_setting('app.organization_id', true), '')::uuid)
  WITH CHECK (organization_id = nullif(current_setting('app.organization_id', true), '')::uuid);

GRANT SELECT, INSERT ON workforce.employee_concern_investigation_updates TO wyatt_app;
