CREATE TABLE projects.asset_handoffs (
  organization_id uuid NOT NULL REFERENCES organization.workspaces(organization_id) ON DELETE CASCADE,
  id uuid NOT NULL,
  asset_id uuid NOT NULL,
  from_custodian_principal_id uuid NOT NULL,
  to_custodian_principal_id uuid NOT NULL,
  recorded_by_principal_id uuid NOT NULL,
  handed_off_at timestamptz NOT NULL,
  PRIMARY KEY (organization_id, id),
  FOREIGN KEY (organization_id, asset_id)
    REFERENCES projects.assets (organization_id, id) ON DELETE CASCADE,
  CHECK (from_custodian_principal_id <> to_custodian_principal_id)
);

CREATE INDEX project_asset_handoffs_asset_history
  ON projects.asset_handoffs (organization_id, asset_id, handed_off_at, id);

ALTER TABLE projects.asset_handoffs ENABLE ROW LEVEL SECURITY;
ALTER TABLE projects.asset_handoffs FORCE ROW LEVEL SECURITY;
CREATE POLICY project_asset_handoffs_scope ON projects.asset_handoffs
  USING (organization_id = nullif(current_setting('app.organization_id', true), '')::uuid)
  WITH CHECK (organization_id = nullif(current_setting('app.organization_id', true), '')::uuid);

GRANT SELECT, INSERT ON projects.asset_handoffs TO wyatt_app;
GRANT UPDATE (custodian_principal_id) ON projects.asset_assignments TO wyatt_app;
