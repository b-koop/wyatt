CREATE TABLE access.approved_mover_access_changes (
  organization_id uuid NOT NULL REFERENCES organization.workspaces (organization_id) ON DELETE CASCADE,
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  worker_principal_id text NOT NULL,
  approval_reference text NOT NULL,
  authorized_entitlements text[] NOT NULL,
  approved_by text NOT NULL,
  approved_at timestamptz NOT NULL,
  reconciliation jsonb,
  reviewed_at timestamptz,
  PRIMARY KEY (organization_id, id),
  UNIQUE (organization_id, worker_principal_id, approval_reference),
  CHECK ((reviewed_at IS NULL) = (reconciliation IS NULL) AND reviewed_at >= approved_at)
);

ALTER TABLE access.approved_mover_access_changes ENABLE ROW LEVEL SECURITY;
ALTER TABLE access.approved_mover_access_changes FORCE ROW LEVEL SECURITY;
CREATE POLICY mover_access_changes_scope ON access.approved_mover_access_changes
  USING (organization_id = nullif(current_setting('app.organization_id', true), '')::uuid)
  WITH CHECK (organization_id = nullif(current_setting('app.organization_id', true), '')::uuid);

GRANT SELECT, INSERT ON access.approved_mover_access_changes TO wyatt_app;
GRANT UPDATE (reconciliation, reviewed_at) ON access.approved_mover_access_changes TO wyatt_app;
