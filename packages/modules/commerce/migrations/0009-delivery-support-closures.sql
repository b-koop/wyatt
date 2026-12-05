CREATE TABLE commerce.delivery_support_retention_policies (
  organization_id uuid NOT NULL REFERENCES organization.workspaces(organization_id) ON DELETE CASCADE,
  recorded_at timestamptz NOT NULL,
  retain_for_days integer NOT NULL CHECK (retain_for_days > 0),
  recorded_by text NOT NULL,
  PRIMARY KEY (organization_id, recorded_at)
);

CREATE TABLE commerce.delivery_support_resolutions (
  organization_id uuid NOT NULL,
  request_id uuid NOT NULL,
  resolution text NOT NULL CHECK (length(btrim(resolution)) > 0),
  resolved_at timestamptz NOT NULL,
  resolved_by text NOT NULL,
  PRIMARY KEY (organization_id, request_id),
  FOREIGN KEY (organization_id, request_id)
    REFERENCES commerce.delivery_support_requests (organization_id, id) ON DELETE CASCADE
);

CREATE TABLE commerce.delivery_support_closures (
  organization_id uuid NOT NULL,
  request_id uuid NOT NULL,
  closed_at timestamptz NOT NULL,
  closed_by text NOT NULL,
  retain_until timestamptz CHECK (retain_until > closed_at),
  PRIMARY KEY (organization_id, request_id),
  FOREIGN KEY (organization_id, request_id)
    REFERENCES commerce.delivery_support_resolutions (organization_id, request_id) ON DELETE CASCADE
);

ALTER TABLE commerce.delivery_support_retention_policies ENABLE ROW LEVEL SECURITY;
ALTER TABLE commerce.delivery_support_retention_policies FORCE ROW LEVEL SECURITY;
CREATE POLICY delivery_support_retention_policies_scope ON commerce.delivery_support_retention_policies
  USING (organization_id = nullif(current_setting('app.organization_id', true), '')::uuid);

ALTER TABLE commerce.delivery_support_resolutions ENABLE ROW LEVEL SECURITY;
ALTER TABLE commerce.delivery_support_resolutions FORCE ROW LEVEL SECURITY;
CREATE POLICY delivery_support_resolutions_scope ON commerce.delivery_support_resolutions
  USING (organization_id = nullif(current_setting('app.organization_id', true), '')::uuid);

ALTER TABLE commerce.delivery_support_closures ENABLE ROW LEVEL SECURITY;
ALTER TABLE commerce.delivery_support_closures FORCE ROW LEVEL SECURITY;
CREATE POLICY delivery_support_closures_scope ON commerce.delivery_support_closures
  USING (organization_id = nullif(current_setting('app.organization_id', true), '')::uuid);

GRANT SELECT, INSERT ON commerce.delivery_support_retention_policies, commerce.delivery_support_resolutions,
  commerce.delivery_support_closures TO wyatt_app;
