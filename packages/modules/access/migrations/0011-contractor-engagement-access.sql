CREATE TABLE access.contractor_engagement_scopes (
  organization_id uuid NOT NULL,
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  contractor_principal_id text NOT NULL,
  entitlement text NOT NULL,
  work_purpose text NOT NULL,
  approved_at timestamptz NOT NULL,
  approved_by text NOT NULL,
  ends_at timestamptz NOT NULL CHECK (ends_at > approved_at),
  PRIMARY KEY (organization_id, id)
);

CREATE TABLE access.contractor_engagement_requests (
  organization_id uuid NOT NULL,
  scope_id uuid NOT NULL,
  requested_at timestamptz NOT NULL,
  PRIMARY KEY (organization_id, scope_id),
  FOREIGN KEY (organization_id, scope_id) REFERENCES access.contractor_engagement_scopes (organization_id, id)
);

ALTER TABLE access.contractor_engagement_scopes ENABLE ROW LEVEL SECURITY;
ALTER TABLE access.contractor_engagement_scopes FORCE ROW LEVEL SECURITY;
CREATE POLICY contractor_engagement_scopes_scope ON access.contractor_engagement_scopes
  USING (organization_id = nullif(current_setting('app.organization_id', true), '')::uuid);

ALTER TABLE access.contractor_engagement_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE access.contractor_engagement_requests FORCE ROW LEVEL SECURITY;
CREATE POLICY contractor_engagement_requests_scope ON access.contractor_engagement_requests
  USING (organization_id = nullif(current_setting('app.organization_id', true), '')::uuid);

GRANT SELECT, INSERT ON access.contractor_engagement_scopes, access.contractor_engagement_requests TO wyatt_app;
