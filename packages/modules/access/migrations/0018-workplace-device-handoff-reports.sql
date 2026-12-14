CREATE TABLE access.workplace_device_handoff_reports (
  organization_id uuid NOT NULL,
  asset_reference text NOT NULL,
  handoff_reference text NOT NULL,
  serial_number text NOT NULL,
  reported_at timestamptz NOT NULL,
  reported_by text NOT NULL,
  PRIMARY KEY (organization_id, asset_reference),
  UNIQUE (organization_id, handoff_reference),
  FOREIGN KEY (organization_id, asset_reference)
    REFERENCES access.workplace_devices (organization_id, asset_reference) ON DELETE CASCADE
);

ALTER TABLE access.workplace_device_handoff_reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE access.workplace_device_handoff_reports FORCE ROW LEVEL SECURITY;
CREATE POLICY workplace_device_handoff_reports_scope ON access.workplace_device_handoff_reports
  USING (organization_id = nullif(current_setting('app.organization_id', true), '')::uuid)
  WITH CHECK (organization_id = nullif(current_setting('app.organization_id', true), '')::uuid);

GRANT SELECT, INSERT ON access.workplace_device_handoff_reports TO wyatt_app;
