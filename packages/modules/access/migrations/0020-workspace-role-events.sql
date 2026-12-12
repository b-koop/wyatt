CREATE TABLE access.workspace_role_events (
  organization_id uuid NOT NULL REFERENCES organization.workspaces(organization_id) ON DELETE CASCADE,
  event_id bigint GENERATED ALWAYS AS IDENTITY,
  target_principal_id text NOT NULL CHECK (length(btrim(target_principal_id)) BETWEEN 1 AND 255),
  role_id text NOT NULL CHECK (role_id IN ('employee', 'hr-reviewer')),
  action text NOT NULL CHECK (action IN ('grant', 'revoke')),
  actor_principal_id text NOT NULL CHECK (length(btrim(actor_principal_id)) > 0),
  recorded_at timestamptz NOT NULL,
  PRIMARY KEY (organization_id, event_id),
  CHECK (target_principal_id <> actor_principal_id)
);

CREATE INDEX workspace_role_events_assignment_history
  ON access.workspace_role_events (organization_id, target_principal_id, role_id, event_id DESC);

ALTER TABLE access.workspace_role_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE access.workspace_role_events FORCE ROW LEVEL SECURITY;

CREATE POLICY workspace_role_events_scope ON access.workspace_role_events
  USING (organization_id = NULLIF(current_setting('app.organization_id', true), '')::uuid)
  WITH CHECK (organization_id = NULLIF(current_setting('app.organization_id', true), '')::uuid);

REVOKE ALL ON access.workspace_role_events FROM PUBLIC, wyatt_app, wyatt_worker, wyatt_auth;
GRANT SELECT, INSERT ON access.workspace_role_events TO wyatt_app;
