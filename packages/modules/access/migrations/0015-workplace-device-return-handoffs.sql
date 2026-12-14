CREATE TABLE access.workplace_device_return_handoffs (
  organization_id uuid NOT NULL,
  asset_reference text NOT NULL,
  handed_off_at timestamptz NOT NULL,
  PRIMARY KEY (organization_id, asset_reference),
  FOREIGN KEY (organization_id, asset_reference)
    REFERENCES access.workplace_devices (organization_id, asset_reference) ON DELETE CASCADE
);

ALTER TABLE access.workplace_device_return_handoffs ENABLE ROW LEVEL SECURITY;
ALTER TABLE access.workplace_device_return_handoffs FORCE ROW LEVEL SECURITY;
CREATE POLICY workplace_device_return_handoffs_scope ON access.workplace_device_return_handoffs
  USING (organization_id = nullif(current_setting('app.organization_id', true), '')::uuid);

GRANT SELECT, INSERT ON access.workplace_device_return_handoffs TO wyatt_app;
