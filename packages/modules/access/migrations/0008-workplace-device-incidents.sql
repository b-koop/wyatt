CREATE TABLE access.workplace_devices (
  organization_id uuid NOT NULL REFERENCES organization.workspaces (organization_id) ON DELETE CASCADE,
  asset_reference text NOT NULL,
  assigned_principal_id text NOT NULL,
  registered_at timestamptz NOT NULL,
  registered_by text NOT NULL,
  PRIMARY KEY (organization_id, asset_reference)
);

CREATE TABLE access.workplace_device_incidents (
  organization_id uuid NOT NULL,
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  asset_reference text NOT NULL,
  reporting_principal_id text NOT NULL,
  reported_at timestamptz NOT NULL,
  assessed_at timestamptz,
  assessed_by text,
  response_entitlements text[],
  PRIMARY KEY (organization_id, id),
  FOREIGN KEY (organization_id, asset_reference) REFERENCES access.workplace_devices (organization_id, asset_reference) ON DELETE CASCADE,
  CHECK ((assessed_at IS NULL) = (assessed_by IS NULL)
    AND (assessed_at IS NULL) = (response_entitlements IS NULL) AND assessed_at >= reported_at)
);

ALTER TABLE access.workplace_devices ENABLE ROW LEVEL SECURITY;
ALTER TABLE access.workplace_devices FORCE ROW LEVEL SECURITY;
CREATE POLICY workplace_devices_scope ON access.workplace_devices
  USING (organization_id = nullif(current_setting('app.organization_id', true), '')::uuid)
  WITH CHECK (organization_id = nullif(current_setting('app.organization_id', true), '')::uuid);

ALTER TABLE access.workplace_device_incidents ENABLE ROW LEVEL SECURITY;
ALTER TABLE access.workplace_device_incidents FORCE ROW LEVEL SECURITY;
CREATE POLICY workplace_device_incidents_scope ON access.workplace_device_incidents
  USING (organization_id = nullif(current_setting('app.organization_id', true), '')::uuid)
  WITH CHECK (organization_id = nullif(current_setting('app.organization_id', true), '')::uuid);

GRANT SELECT, INSERT ON access.workplace_devices, access.workplace_device_incidents TO wyatt_app;
GRANT UPDATE (assessed_at, assessed_by, response_entitlements) ON access.workplace_device_incidents TO wyatt_app;
