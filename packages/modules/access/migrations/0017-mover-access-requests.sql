ALTER TABLE access.approved_mover_access_changes ADD COLUMN work_purpose text;

CREATE TABLE access.mover_access_requests (
  organization_id uuid NOT NULL,
  change_id uuid NOT NULL,
  entitlement text NOT NULL,
  requested_at timestamptz NOT NULL,
  PRIMARY KEY (organization_id, change_id, entitlement),
  FOREIGN KEY (organization_id, change_id)
    REFERENCES access.approved_mover_access_changes (organization_id, id) ON DELETE CASCADE
);

ALTER TABLE access.mover_access_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE access.mover_access_requests FORCE ROW LEVEL SECURITY;
CREATE POLICY mover_access_requests_scope ON access.mover_access_requests
  USING (organization_id = nullif(current_setting('app.organization_id', true), '')::uuid);

GRANT SELECT, INSERT ON access.mover_access_requests TO wyatt_app;
