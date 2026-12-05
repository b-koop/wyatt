CREATE TABLE timekeeping.shift_display_policies (
  organization_id uuid PRIMARY KEY REFERENCES organization.workspaces(organization_id) ON DELETE CASCADE,
  time_zone text NOT NULL CHECK (length(btrim(time_zone)) > 0),
  confirmed_by text NOT NULL,
  confirmed_at timestamptz NOT NULL
);

ALTER TABLE timekeeping.shift_display_policies ENABLE ROW LEVEL SECURITY;
ALTER TABLE timekeeping.shift_display_policies FORCE ROW LEVEL SECURITY;
CREATE POLICY timekeeping_shift_display_policy_scope ON timekeeping.shift_display_policies
  USING (organization_id = NULLIF(current_setting('app.organization_id', true), '')::uuid)
  WITH CHECK (organization_id = NULLIF(current_setting('app.organization_id', true), '')::uuid);
GRANT SELECT, INSERT ON timekeeping.shift_display_policies TO wyatt_app;
