CREATE TABLE timekeeping.worked_shift_correction_history (
  organization_id uuid NOT NULL,
  correction_request_id uuid NOT NULL,
  event_id uuid NOT NULL,
  worked_shift_id uuid NOT NULL,
  event_sequence integer NOT NULL CHECK (event_sequence > 0),
  employee_principal_id text NOT NULL CHECK (length(btrim(employee_principal_id)) > 0),
  actor_principal_id text NOT NULL CHECK (length(btrim(actor_principal_id)) > 0),
  event_type text NOT NULL CHECK (event_type IN ('requested', 'approved', 'declined')),
  status text NOT NULL CHECK (status IN ('pending', 'approved', 'declined')),
  proposed_started_at text NOT NULL CHECK (length(btrim(proposed_started_at)) > 0 AND proposed_started_at !~ '[[:cntrl:]]'),
  proposed_ended_at text NOT NULL CHECK (length(btrim(proposed_ended_at)) > 0 AND proposed_ended_at !~ '[[:cntrl:]]'),
  proposed_unpaid_break_minutes integer NOT NULL CHECK (proposed_unpaid_break_minutes >= 0),
  reason text CHECK (reason IS NULL OR (length(btrim(reason)) > 0 AND reason !~ '[[:cntrl:]]')),
  recorded_at timestamptz NOT NULL,
  PRIMARY KEY (organization_id, correction_request_id, event_sequence),
  UNIQUE (organization_id, event_id),
  FOREIGN KEY (organization_id, worked_shift_id)
    REFERENCES timekeeping.worked_shifts (organization_id, id) ON DELETE CASCADE,
  CHECK (
    (event_type = 'requested' AND status = 'pending' AND reason IS NOT NULL)
    OR (event_type = 'approved' AND status = 'approved')
    OR (event_type = 'declined' AND status = 'declined' AND reason IS NOT NULL)
  )
);

ALTER TABLE timekeeping.worked_shift_correction_history OWNER TO wyatt_owner;
ALTER TABLE timekeeping.worked_shift_correction_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE timekeeping.worked_shift_correction_history FORCE ROW LEVEL SECURITY;

CREATE POLICY timekeeping_worked_shift_correction_history_tenant_scope ON timekeeping.worked_shift_correction_history
  USING (organization_id = NULLIF(current_setting('app.organization_id', true), '')::uuid)
  WITH CHECK (organization_id = NULLIF(current_setting('app.organization_id', true), '')::uuid);

GRANT SELECT, INSERT ON timekeeping.worked_shift_correction_history TO wyatt_app;

CREATE INDEX timekeeping_worked_shift_correction_history_shift_idx
  ON timekeeping.worked_shift_correction_history (organization_id, worked_shift_id, event_sequence);

CREATE INDEX timekeeping_worked_shift_correction_history_employee_idx
  ON timekeeping.worked_shift_correction_history (organization_id, employee_principal_id, correction_request_id, event_sequence);
