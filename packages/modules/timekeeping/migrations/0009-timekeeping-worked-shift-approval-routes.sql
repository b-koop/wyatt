CREATE TABLE timekeeping.worked_shift_approval_routes (
  organization_id uuid NOT NULL,
  worked_shift_id uuid NOT NULL,
  assigned_approver_principal_id text NOT NULL CHECK (length(btrim(assigned_approver_principal_id)) > 0),
  route_kind text NOT NULL CHECK (route_kind IN ('reassignment', 'escalation')),
  target_principal_id text NOT NULL CHECK (length(btrim(target_principal_id)) > 0),
  configured_by text NOT NULL,
  configured_at timestamptz NOT NULL,
  PRIMARY KEY (organization_id, worked_shift_id),
  FOREIGN KEY (organization_id, worked_shift_id)
    REFERENCES timekeeping.worked_shifts(organization_id, id) ON DELETE CASCADE,
  CHECK (target_principal_id <> assigned_approver_principal_id)
);

ALTER TABLE timekeeping.worked_shift_approval_routes ENABLE ROW LEVEL SECURITY;
ALTER TABLE timekeeping.worked_shift_approval_routes FORCE ROW LEVEL SECURITY;
CREATE POLICY timekeeping_worked_shift_approval_route_scope ON timekeeping.worked_shift_approval_routes
  USING (organization_id = NULLIF(current_setting('app.organization_id', true), '')::uuid)
  WITH CHECK (organization_id = NULLIF(current_setting('app.organization_id', true), '')::uuid);
GRANT SELECT, INSERT ON timekeeping.worked_shift_approval_routes TO wyatt_app;
