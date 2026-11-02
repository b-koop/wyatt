CREATE SCHEMA IF NOT EXISTS recruiting;

CREATE TABLE recruiting.requisitions (
  organization_id uuid NOT NULL REFERENCES organization.workspaces(organization_id) ON DELETE CASCADE,
  id uuid NOT NULL,
  role_title text NOT NULL CHECK (length(btrim(role_title)) > 0),
  approved_budget_reference text NOT NULL CHECK (length(btrim(approved_budget_reference)) > 0),
  location text NOT NULL CHECK (length(btrim(location)) > 0),
  hiring_manager_id text NOT NULL CHECK (length(btrim(hiring_manager_id)) > 0),
  status text NOT NULL CHECK (status = 'sourcing'),
  opened_at timestamptz NOT NULL,
  opened_by_principal_id text NOT NULL CHECK (length(btrim(opened_by_principal_id)) > 0),
  PRIMARY KEY (organization_id, id)
);

ALTER TABLE recruiting.requisitions ENABLE ROW LEVEL SECURITY;
ALTER TABLE recruiting.requisitions FORCE ROW LEVEL SECURITY;

CREATE POLICY recruiting_requisitions_tenant_scope ON recruiting.requisitions
  USING (organization_id = NULLIF(current_setting('app.organization_id', true), '')::uuid)
  WITH CHECK (organization_id = NULLIF(current_setting('app.organization_id', true), '')::uuid);

GRANT USAGE ON SCHEMA recruiting TO wyatt_app;
GRANT SELECT, INSERT ON recruiting.requisitions TO wyatt_app;

