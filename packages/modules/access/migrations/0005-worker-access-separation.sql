CREATE TABLE access.worker_access_separations (
  organization_id uuid NOT NULL REFERENCES organization.workspaces (organization_id) ON DELETE CASCADE,
  worker_principal_id text NOT NULL,
  effective_at timestamptz NOT NULL,
  recorded_at timestamptz NOT NULL,
  recorded_by text NOT NULL,
  processed_at timestamptz,
  recovery_owner_principal_id text,
  credential_delay_reason text,
  credential_confirmation_reference text,
  credential_removed_at timestamptz,
  PRIMARY KEY (organization_id, worker_principal_id),
  CHECK ((processed_at IS NULL) = (recovery_owner_principal_id IS NULL)),
  CHECK (processed_at >= effective_at AND processed_at >= recorded_at),
  CHECK ((credential_removed_at IS NULL) = (credential_confirmation_reference IS NULL)),
  CHECK (credential_removed_at IS NULL OR (processed_at IS NOT NULL AND credential_removed_at >= processed_at)),
  CHECK (processed_at IS NULL OR credential_delay_reason IS NOT NULL OR credential_removed_at IS NOT NULL)
);

ALTER TABLE access.worker_access_separations ENABLE ROW LEVEL SECURITY;
ALTER TABLE access.worker_access_separations FORCE ROW LEVEL SECURITY;
CREATE POLICY worker_access_separation_scope ON access.worker_access_separations
  USING (organization_id = nullif(current_setting('app.organization_id', true), '')::uuid)
  WITH CHECK (organization_id = nullif(current_setting('app.organization_id', true), '')::uuid);

GRANT SELECT, INSERT ON access.worker_access_separations TO wyatt_app;
GRANT UPDATE (processed_at, recovery_owner_principal_id, credential_delay_reason, credential_confirmation_reference, credential_removed_at)
  ON access.worker_access_separations TO wyatt_app;
