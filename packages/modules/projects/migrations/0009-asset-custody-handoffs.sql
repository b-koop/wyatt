CREATE TABLE projects.asset_custody_handoffs (
  organization_id uuid NOT NULL,
  asset_id uuid NOT NULL,
  previous_custodian_principal_id uuid NOT NULL,
  next_custodian_principal_id uuid NOT NULL,
  handed_off_at timestamptz NOT NULL,
  recorded_by uuid NOT NULL,
  PRIMARY KEY (organization_id, asset_id, handed_off_at),
  FOREIGN KEY (organization_id, asset_id)
    REFERENCES projects.asset_assignments (organization_id, asset_id) ON DELETE CASCADE,
  CHECK (previous_custodian_principal_id <> next_custodian_principal_id)
);

ALTER TABLE projects.asset_custody_handoffs ENABLE ROW LEVEL SECURITY;
ALTER TABLE projects.asset_custody_handoffs FORCE ROW LEVEL SECURITY;
CREATE POLICY asset_custody_handoffs_scope ON projects.asset_custody_handoffs
  USING (organization_id = nullif(current_setting('app.organization_id', true), '')::uuid)
  WITH CHECK (organization_id = nullif(current_setting('app.organization_id', true), '')::uuid);

GRANT SELECT, INSERT ON projects.asset_custody_handoffs TO wyatt_app;
