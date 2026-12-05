CREATE TABLE access.workplace_device_receipts (
  organization_id uuid NOT NULL,
  asset_reference text NOT NULL,
  confirmed_at timestamptz NOT NULL,
  PRIMARY KEY (organization_id, asset_reference),
  FOREIGN KEY (organization_id, asset_reference)
    REFERENCES access.workplace_devices (organization_id, asset_reference) ON DELETE CASCADE
);

ALTER TABLE access.workplace_device_receipts ENABLE ROW LEVEL SECURITY;
ALTER TABLE access.workplace_device_receipts FORCE ROW LEVEL SECURITY;
CREATE POLICY workplace_device_receipts_scope ON access.workplace_device_receipts
  USING (organization_id = nullif(current_setting('app.organization_id', true), '')::uuid);

GRANT SELECT, INSERT ON access.workplace_device_receipts TO wyatt_app;
