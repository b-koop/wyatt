CREATE TABLE projects.asset_maintenance (
  organization_id uuid NOT NULL,
  asset_id uuid NOT NULL,
  starts_on date NOT NULL,
  ends_on date NOT NULL CHECK (ends_on >= starts_on),
  reason text NOT NULL,
  recorded_at timestamptz NOT NULL,
  PRIMARY KEY (organization_id, asset_id, starts_on, ends_on),
  FOREIGN KEY (organization_id, asset_id)
    REFERENCES projects.assets (organization_id, id) ON DELETE CASCADE
);

CREATE TABLE projects.asset_alternatives (
  organization_id uuid NOT NULL,
  id uuid NOT NULL,
  asset_id uuid NOT NULL,
  plan_id uuid NOT NULL,
  details jsonb NOT NULL CHECK (jsonb_typeof(details) = 'object'),
  requested_at timestamptz NOT NULL,
  PRIMARY KEY (organization_id, id),
  FOREIGN KEY (organization_id, asset_id) REFERENCES projects.assets (organization_id, id) ON DELETE CASCADE,
  FOREIGN KEY (organization_id, plan_id) REFERENCES projects.project_plans (organization_id, id) ON DELETE CASCADE
);

ALTER TABLE projects.asset_maintenance ENABLE ROW LEVEL SECURITY;
ALTER TABLE projects.asset_maintenance FORCE ROW LEVEL SECURITY;
CREATE POLICY asset_maintenance_scope ON projects.asset_maintenance
  USING (organization_id = nullif(current_setting('app.organization_id', true), '')::uuid);

ALTER TABLE projects.asset_alternatives ENABLE ROW LEVEL SECURITY;
ALTER TABLE projects.asset_alternatives FORCE ROW LEVEL SECURITY;
CREATE POLICY asset_alternatives_scope ON projects.asset_alternatives
  USING (organization_id = nullif(current_setting('app.organization_id', true), '')::uuid);

GRANT SELECT, INSERT ON projects.asset_maintenance, projects.asset_alternatives TO wyatt_app;
