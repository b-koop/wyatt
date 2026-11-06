CREATE SCHEMA IF NOT EXISTS access;
REVOKE ALL ON SCHEMA access FROM PUBLIC, wyatt_worker, wyatt_auth;
GRANT USAGE ON SCHEMA access TO wyatt_app;

CREATE TABLE access.contractor_memberships (
  organization_id uuid NOT NULL REFERENCES organization.workspaces(organization_id) ON DELETE CASCADE,
  principal_id text NOT NULL CHECK (length(btrim(principal_id)) > 0),
  invitation_id uuid NOT NULL,
  granted_at timestamptz NOT NULL,
  PRIMARY KEY (organization_id, principal_id),
  UNIQUE (organization_id, invitation_id)
);

ALTER TABLE access.contractor_memberships ENABLE ROW LEVEL SECURITY;
ALTER TABLE access.contractor_memberships FORCE ROW LEVEL SECURITY;

CREATE POLICY access_contractor_memberships_tenant_scope ON access.contractor_memberships
  USING (organization_id = NULLIF(current_setting('app.organization_id', true), '')::uuid)
  WITH CHECK (organization_id = NULLIF(current_setting('app.organization_id', true), '')::uuid);

REVOKE ALL ON ALL TABLES IN SCHEMA access FROM PUBLIC, wyatt_worker, wyatt_auth;
GRANT SELECT, INSERT ON access.contractor_memberships TO wyatt_app;
ALTER DEFAULT PRIVILEGES FOR ROLE wyatt_owner IN SCHEMA access
  GRANT SELECT, INSERT ON TABLES TO wyatt_app;
