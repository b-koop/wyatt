ALTER TABLE workforce.employee_manager_concerns
  ADD COLUMN acknowledged_at timestamptz,
  ADD COLUMN acknowledged_by text,
  ADD CONSTRAINT employee_manager_concern_acknowledgement
    CHECK ((acknowledged_at IS NULL) = (acknowledged_by IS NULL) AND acknowledged_at >= received_at);

GRANT UPDATE (acknowledged_at, acknowledged_by) ON workforce.employee_manager_concerns TO wyatt_app;
