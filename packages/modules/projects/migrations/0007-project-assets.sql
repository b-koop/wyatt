CREATE TABLE projects.assets (
  organization_id uuid NOT NULL REFERENCES organization.workspaces(organization_id) ON DELETE CASCADE,
  id uuid NOT NULL,
  name text NOT NULL,
  supported_uses jsonb NOT NULL CHECK (jsonb_typeof(supported_uses) = 'array'),
  recorded_at timestamptz NOT NULL,
  PRIMARY KEY (organization_id, id)
);

CREATE TABLE projects.asset_assignments (
  organization_id uuid NOT NULL,
  asset_id uuid NOT NULL,
  plan_id uuid NOT NULL,
  task_index bigint NOT NULL CHECK (task_index >= 0),
  custodian_principal_id uuid NOT NULL,
  intended_use text NOT NULL,
  review_date date NOT NULL,
  assigned_at timestamptz NOT NULL,
  PRIMARY KEY (organization_id, asset_id),
  FOREIGN KEY (organization_id, asset_id)
    REFERENCES projects.assets (organization_id, id) ON DELETE CASCADE,
  FOREIGN KEY (organization_id, plan_id)
    REFERENCES projects.project_plans (organization_id, id) ON DELETE CASCADE
);

ALTER TABLE projects.assets ENABLE ROW LEVEL SECURITY;
ALTER TABLE projects.assets FORCE ROW LEVEL SECURITY;
CREATE POLICY project_assets_scope ON projects.assets
  USING (organization_id = nullif(current_setting('app.organization_id', true), '')::uuid);

ALTER TABLE projects.asset_assignments ENABLE ROW LEVEL SECURITY;
ALTER TABLE projects.asset_assignments FORCE ROW LEVEL SECURITY;
CREATE POLICY project_asset_assignments_scope ON projects.asset_assignments
  USING (organization_id = nullif(current_setting('app.organization_id', true), '')::uuid);

GRANT SELECT, INSERT ON projects.assets, projects.asset_assignments TO wyatt_app;
