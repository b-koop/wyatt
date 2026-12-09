CREATE TABLE access.workplace_device_handoff_acknowledgements (
  organization_id uuid NOT NULL,
  asset_reference text NOT NULL,
  serial_number text NOT NULL,
  acknowledged_at timestamptz NOT NULL,
  acknowledged_by text NOT NULL,
  PRIMARY KEY (organization_id, asset_reference),
  FOREIGN KEY (organization_id, asset_reference)
    REFERENCES access.workplace_device_handoff_reports (organization_id, asset_reference) ON DELETE CASCADE
);

CREATE TABLE access.workplace_device_handoff_disputes (
  organization_id uuid NOT NULL,
  asset_reference text NOT NULL,
  discrepancy_kind text NOT NULL CHECK (discrepancy_kind IN ('not_received', 'serial_mismatch')),
  reported_serial_number text,
  reported_at timestamptz NOT NULL,
  reported_by text NOT NULL,
  PRIMARY KEY (organization_id, asset_reference),
  FOREIGN KEY (organization_id, asset_reference)
    REFERENCES access.workplace_device_handoff_reports (organization_id, asset_reference) ON DELETE CASCADE,
  CHECK ((discrepancy_kind = 'serial_mismatch') = (reported_serial_number IS NOT NULL))
);

ALTER TABLE access.workplace_device_handoff_acknowledgements ENABLE ROW LEVEL SECURITY;
ALTER TABLE access.workplace_device_handoff_acknowledgements FORCE ROW LEVEL SECURITY;
CREATE POLICY workplace_device_handoff_acknowledgements_scope ON access.workplace_device_handoff_acknowledgements
  USING (organization_id = nullif(current_setting('app.organization_id', true), '')::uuid)
  WITH CHECK (organization_id = nullif(current_setting('app.organization_id', true), '')::uuid);
ALTER TABLE access.workplace_device_handoff_disputes ENABLE ROW LEVEL SECURITY;
ALTER TABLE access.workplace_device_handoff_disputes FORCE ROW LEVEL SECURITY;
CREATE POLICY workplace_device_handoff_disputes_scope ON access.workplace_device_handoff_disputes
  USING (organization_id = nullif(current_setting('app.organization_id', true), '')::uuid)
  WITH CHECK (organization_id = nullif(current_setting('app.organization_id', true), '')::uuid);

GRANT SELECT, INSERT ON access.workplace_device_handoff_acknowledgements, access.workplace_device_handoff_disputes TO wyatt_app;
