CREATE TABLE timekeeping.public_holidays (
  organization_id uuid NOT NULL REFERENCES organization.workspaces(organization_id) ON DELETE CASCADE,
  holiday_date date NOT NULL,
  label text NOT NULL CHECK (length(btrim(label)) > 0 AND label !~ '[[:cntrl:]]'),
  affects_scheduled_work boolean NOT NULL,
  recorded_by text NOT NULL,
  recorded_at timestamptz NOT NULL,
  PRIMARY KEY (organization_id, holiday_date)
);

ALTER TABLE timekeeping.public_holidays ENABLE ROW LEVEL SECURITY;
ALTER TABLE timekeeping.public_holidays FORCE ROW LEVEL SECURITY;
CREATE POLICY timekeeping_public_holiday_scope ON timekeeping.public_holidays
  USING (organization_id = NULLIF(current_setting('app.organization_id', true), '')::uuid)
  WITH CHECK (organization_id = NULLIF(current_setting('app.organization_id', true), '')::uuid);
GRANT SELECT, INSERT ON timekeeping.public_holidays TO wyatt_app;
