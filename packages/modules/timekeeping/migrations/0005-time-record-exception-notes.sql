CREATE TABLE timekeeping.time_record_exception_notes (
  organization_id uuid NOT NULL REFERENCES organization.workspaces(organization_id) ON DELETE CASCADE,
  id uuid NOT NULL,
  schedule_shift_id uuid NOT NULL,
  employee_principal_id text NOT NULL CHECK (length(btrim(employee_principal_id)) > 0),
  issue text NOT NULL CHECK (issue = 'missing_clock_out'),
  description text NOT NULL CHECK (length(btrim(description)) > 0 AND description !~ '[[:cntrl:]]'),
  next_action text NOT NULL CHECK (next_action IN ('correction', 'review')),
  recorded_by_principal_id text NOT NULL CHECK (length(btrim(recorded_by_principal_id)) > 0),
  recorded_at timestamptz NOT NULL,
  PRIMARY KEY (organization_id, id),
  FOREIGN KEY (organization_id, schedule_shift_id)
    REFERENCES timekeeping.published_shifts (organization_id, id) ON DELETE CASCADE
);

ALTER TABLE timekeeping.time_record_exception_notes OWNER TO wyatt_owner;
ALTER TABLE timekeeping.time_record_exception_notes ENABLE ROW LEVEL SECURITY;
ALTER TABLE timekeeping.time_record_exception_notes FORCE ROW LEVEL SECURITY;

CREATE POLICY timekeeping_time_record_exception_notes_tenant_scope ON timekeeping.time_record_exception_notes
  USING (organization_id = NULLIF(current_setting('app.organization_id', true), '')::uuid)
  WITH CHECK (organization_id = NULLIF(current_setting('app.organization_id', true), '')::uuid);

GRANT SELECT, INSERT ON timekeeping.time_record_exception_notes TO wyatt_app;

CREATE INDEX time_record_exception_notes_shift_idx
  ON timekeeping.time_record_exception_notes (organization_id, schedule_shift_id, recorded_at);
