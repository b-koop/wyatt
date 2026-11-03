CREATE SCHEMA IF NOT EXISTS timekeeping;

CREATE TABLE timekeeping.worked_shifts (
  organization_id uuid NOT NULL REFERENCES organization.workspaces(organization_id) ON DELETE CASCADE,
  id uuid NOT NULL,
  employee_principal_id text NOT NULL CHECK (length(btrim(employee_principal_id)) > 0),
  started_at text NOT NULL CHECK (length(btrim(started_at)) > 0 AND started_at !~ '[[:cntrl:]]'),
  ended_at text NOT NULL CHECK (length(btrim(ended_at)) > 0 AND ended_at !~ '[[:cntrl:]]'),
  unpaid_break_minutes integer NOT NULL CHECK (unpaid_break_minutes >= 0),
  status text NOT NULL CHECK (status = 'submitted'),
  recorded_at timestamptz NOT NULL,
  PRIMARY KEY (organization_id, id)
);

ALTER TABLE timekeeping.worked_shifts ENABLE ROW LEVEL SECURITY;
ALTER TABLE timekeeping.worked_shifts FORCE ROW LEVEL SECURITY;

CREATE POLICY timekeeping_worked_shifts_tenant_scope ON timekeeping.worked_shifts
  USING (organization_id = NULLIF(current_setting('app.organization_id', true), '')::uuid)
  WITH CHECK (organization_id = NULLIF(current_setting('app.organization_id', true), '')::uuid);

GRANT USAGE ON SCHEMA timekeeping TO wyatt_app;
GRANT SELECT, INSERT ON timekeeping.worked_shifts TO wyatt_app;
