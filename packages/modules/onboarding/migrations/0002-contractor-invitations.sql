CREATE TABLE onboarding.contractor_invitations (
  organization_id uuid NOT NULL REFERENCES organization.workspaces(organization_id) ON DELETE CASCADE,
  id uuid NOT NULL,
  contractor_name text NOT NULL CHECK (length(btrim(contractor_name)) > 0),
  destination_email text NOT NULL CHECK (length(btrim(destination_email)) > 0),
  token_hash bytea NOT NULL CHECK (octet_length(token_hash) = 32),
  expires_at timestamptz NOT NULL,
  status text NOT NULL CHECK (status = 'pending'),
  issued_by_principal_id text NOT NULL CHECK (length(btrim(issued_by_principal_id)) > 0),
  issued_at timestamptz NOT NULL,
  PRIMARY KEY (organization_id, id)
);

CREATE UNIQUE INDEX contractor_invitations_pending_email
  ON onboarding.contractor_invitations (organization_id, lower(destination_email))
  WHERE status = 'pending';

ALTER TABLE onboarding.contractor_invitations ENABLE ROW LEVEL SECURITY;
ALTER TABLE onboarding.contractor_invitations FORCE ROW LEVEL SECURITY;

CREATE POLICY onboarding_contractor_invitations_tenant_scope ON onboarding.contractor_invitations
  USING (organization_id = NULLIF(current_setting('app.organization_id', true), '')::uuid)
  WITH CHECK (organization_id = NULLIF(current_setting('app.organization_id', true), '')::uuid);

GRANT SELECT, INSERT ON onboarding.contractor_invitations TO wyatt_app;
