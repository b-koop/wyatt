CREATE TABLE access.workplace_device_returns (
  organization_id uuid NOT NULL,
  asset_reference text NOT NULL,
  former_custodian_principal_id text NOT NULL,
  custody_location text NOT NULL CHECK (char_length(btrim(custody_location)) BETWEEN 1 AND 200),
  disposition text NOT NULL CHECK (disposition IN ('available', 'inspection_required', 'retired')),
  received_at timestamptz NOT NULL,
  received_by text NOT NULL,
  PRIMARY KEY (organization_id, asset_reference),
  FOREIGN KEY (organization_id, asset_reference) REFERENCES access.workplace_devices (organization_id, asset_reference) ON DELETE CASCADE,
  FOREIGN KEY (organization_id, former_custodian_principal_id) REFERENCES access.worker_access_separations (organization_id, worker_principal_id)
);

ALTER TABLE access.workplace_device_returns ENABLE ROW LEVEL SECURITY;
ALTER TABLE access.workplace_device_returns FORCE ROW LEVEL SECURITY;
CREATE POLICY workplace_device_returns_scope ON access.workplace_device_returns
  USING (organization_id = nullif(current_setting('app.organization_id', true), '')::uuid)
  WITH CHECK (organization_id = nullif(current_setting('app.organization_id', true), '')::uuid);

GRANT SELECT, INSERT ON access.workplace_device_returns TO wyatt_app;
