CREATE SCHEMA IF NOT EXISTS organization;

CREATE TABLE organization.workspaces (
  organization_id uuid PRIMARY KEY,
  name text NOT NULL CHECK (length(btrim(name)) > 0),
  primary_operating_jurisdiction text NOT NULL CHECK (length(btrim(primary_operating_jurisdiction)) > 0),
  created_by_principal_id text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE organization.workspaces ENABLE ROW LEVEL SECURITY;
ALTER TABLE organization.workspaces FORCE ROW LEVEL SECURITY;

CREATE POLICY organization_workspaces_tenant_scope ON organization.workspaces
  USING (organization_id = NULLIF(current_setting('app.organization_id', true), '')::uuid)
  WITH CHECK (organization_id = NULLIF(current_setting('app.organization_id', true), '')::uuid);

GRANT USAGE ON SCHEMA organization TO wyatt_app;
GRANT SELECT, INSERT ON organization.workspaces TO wyatt_app;
