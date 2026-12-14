CREATE TABLE access.authorized_joiner_starts (
  organization_id uuid NOT NULL REFERENCES organization.workspaces (organization_id) ON DELETE CASCADE,
  joiner_principal_id text NOT NULL,
  starts_at timestamptz NOT NULL,
  authorized_by text NOT NULL,
  authorized_at timestamptz NOT NULL,
  PRIMARY KEY (organization_id, joiner_principal_id)
);

CREATE TABLE access.joiner_access_requests (
  organization_id uuid NOT NULL,
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  joiner_principal_id text NOT NULL,
  requester_principal_id text NOT NULL,
  entitlement text NOT NULL CHECK (char_length(btrim(entitlement)) BETWEEN 1 AND 200),
  requested_at timestamptz NOT NULL,
  approved_at timestamptz,
  approved_by text,
  provisioned_at timestamptz,
  provisioned_by text,
  last_failed_at timestamptz,
  PRIMARY KEY (organization_id, id),
  FOREIGN KEY (organization_id, joiner_principal_id)
    REFERENCES access.authorized_joiner_starts (organization_id, joiner_principal_id) ON DELETE CASCADE,
  CHECK ((approved_at IS NULL) = (approved_by IS NULL) AND approved_at >= requested_at),
  CHECK ((provisioned_at IS NULL) = (provisioned_by IS NULL)),
  CHECK (provisioned_at IS NULL OR (approved_at IS NOT NULL AND provisioned_at >= approved_at)),
  CHECK (last_failed_at IS NULL OR (approved_at IS NOT NULL AND last_failed_at >= approved_at))
);

ALTER TABLE access.authorized_joiner_starts ENABLE ROW LEVEL SECURITY;
ALTER TABLE access.authorized_joiner_starts FORCE ROW LEVEL SECURITY;
CREATE POLICY joiner_starts_scope ON access.authorized_joiner_starts
  USING (organization_id = nullif(current_setting('app.organization_id', true), '')::uuid)
  WITH CHECK (organization_id = nullif(current_setting('app.organization_id', true), '')::uuid);

ALTER TABLE access.joiner_access_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE access.joiner_access_requests FORCE ROW LEVEL SECURITY;
CREATE POLICY joiner_access_requests_scope ON access.joiner_access_requests
  USING (organization_id = nullif(current_setting('app.organization_id', true), '')::uuid)
  WITH CHECK (organization_id = nullif(current_setting('app.organization_id', true), '')::uuid);

GRANT SELECT, INSERT ON access.authorized_joiner_starts, access.joiner_access_requests TO wyatt_app;
GRANT UPDATE (approved_at, approved_by, provisioned_at, provisioned_by, last_failed_at) ON access.joiner_access_requests TO wyatt_app;
