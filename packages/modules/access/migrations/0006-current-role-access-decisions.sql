CREATE TABLE access.current_role_access_revocations (
  organization_id uuid NOT NULL,
  request_id uuid NOT NULL,
  change_id uuid NOT NULL,
  revoked_by text NOT NULL,
  revoked_at timestamptz NOT NULL,
  PRIMARY KEY (organization_id, request_id),
  FOREIGN KEY (organization_id, request_id) REFERENCES access.joiner_access_requests (organization_id, id) ON DELETE CASCADE,
  FOREIGN KEY (organization_id, change_id) REFERENCES access.approved_mover_access_changes (organization_id, id) ON DELETE CASCADE
);

ALTER TABLE access.current_role_access_revocations ENABLE ROW LEVEL SECURITY;
ALTER TABLE access.current_role_access_revocations FORCE ROW LEVEL SECURITY;
CREATE POLICY current_role_access_revocations_scope ON access.current_role_access_revocations
  USING (organization_id = nullif(current_setting('app.organization_id', true), '')::uuid)
  WITH CHECK (organization_id = nullif(current_setting('app.organization_id', true), '')::uuid);

GRANT SELECT, INSERT ON access.current_role_access_revocations TO wyatt_app;

ALTER TABLE access.approved_mover_access_changes ADD COLUMN remediation_recorded_at timestamptz;
ALTER TABLE access.approved_mover_access_changes ADD CONSTRAINT mover_access_remediation_reviewed
  CHECK (remediation_recorded_at IS NULL OR (reviewed_at IS NOT NULL AND remediation_recorded_at >= reviewed_at));
GRANT UPDATE (remediation_recorded_at) ON access.approved_mover_access_changes TO wyatt_app;
