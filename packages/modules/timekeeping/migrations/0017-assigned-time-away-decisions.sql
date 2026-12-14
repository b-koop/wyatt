CREATE TABLE timekeeping.time_away_approval_assignments (
  organization_id uuid NOT NULL,
  request_id uuid NOT NULL,
  assigned_approver_principal_id text NOT NULL CHECK (length(btrim(assigned_approver_principal_id)) > 0),
  assigned_by text NOT NULL CHECK (length(btrim(assigned_by)) > 0),
  assigned_at timestamptz NOT NULL,
  PRIMARY KEY (organization_id, request_id),
  FOREIGN KEY (organization_id, request_id)
    REFERENCES timekeeping.time_away_requests(organization_id, id) ON DELETE CASCADE
);

ALTER TABLE timekeeping.time_away_approval_assignments ENABLE ROW LEVEL SECURITY;
ALTER TABLE timekeeping.time_away_approval_assignments FORCE ROW LEVEL SECURITY;
CREATE POLICY timekeeping_time_away_assignment_scope ON timekeeping.time_away_approval_assignments
  USING (organization_id = NULLIF(current_setting('app.organization_id', true), '')::uuid)
  WITH CHECK (organization_id = NULLIF(current_setting('app.organization_id', true), '')::uuid);
GRANT SELECT, INSERT ON timekeeping.time_away_approval_assignments TO wyatt_app;
