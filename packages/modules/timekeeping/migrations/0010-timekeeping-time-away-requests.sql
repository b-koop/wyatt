CREATE TABLE timekeeping.time_away_policies (
  organization_id uuid NOT NULL REFERENCES organization.workspaces(organization_id) ON DELETE CASCADE,
  policy_reference text NOT NULL CHECK (length(btrim(policy_reference)) > 0),
  configured_by text NOT NULL,
  configured_at timestamptz NOT NULL,
  PRIMARY KEY (organization_id, policy_reference)
);

CREATE TABLE timekeeping.time_away_requests (
  organization_id uuid NOT NULL,
  id uuid NOT NULL,
  employee_principal_id text NOT NULL CHECK (length(btrim(employee_principal_id)) > 0),
  request_reference text NOT NULL CHECK (length(btrim(request_reference)) > 0),
  policy_reference text NOT NULL,
  start_date date NOT NULL,
  end_date date NOT NULL CHECK (end_date >= start_date),
  submitted_at timestamptz NOT NULL,
  PRIMARY KEY (organization_id, id),
  UNIQUE (organization_id, employee_principal_id, request_reference),
  FOREIGN KEY (organization_id, policy_reference)
    REFERENCES timekeeping.time_away_policies(organization_id, policy_reference) ON DELETE CASCADE
);

ALTER TABLE timekeeping.time_away_policies ENABLE ROW LEVEL SECURITY;
ALTER TABLE timekeeping.time_away_policies FORCE ROW LEVEL SECURITY;
CREATE POLICY timekeeping_time_away_policy_scope ON timekeeping.time_away_policies
  USING (organization_id = NULLIF(current_setting('app.organization_id', true), '')::uuid)
  WITH CHECK (organization_id = NULLIF(current_setting('app.organization_id', true), '')::uuid);

ALTER TABLE timekeeping.time_away_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE timekeeping.time_away_requests FORCE ROW LEVEL SECURITY;
CREATE POLICY timekeeping_time_away_request_scope ON timekeeping.time_away_requests
  USING (organization_id = NULLIF(current_setting('app.organization_id', true), '')::uuid)
  WITH CHECK (organization_id = NULLIF(current_setting('app.organization_id', true), '')::uuid);
GRANT SELECT, INSERT ON timekeeping.time_away_policies, timekeeping.time_away_requests TO wyatt_app;
