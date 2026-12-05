CREATE TABLE timekeeping.payroll_time_reconciliations (
  organization_id uuid NOT NULL REFERENCES organization.workspaces(organization_id) ON DELETE CASCADE,
  reconciliation_reference text NOT NULL CHECK (length(btrim(reconciliation_reference)) > 0),
  snapshot jsonb NOT NULL CHECK (jsonb_typeof(snapshot) = 'object'),
  recorded_by text NOT NULL,
  recorded_at timestamptz NOT NULL,
  PRIMARY KEY (organization_id, reconciliation_reference)
);

ALTER TABLE timekeeping.payroll_time_reconciliations ENABLE ROW LEVEL SECURITY;
ALTER TABLE timekeeping.payroll_time_reconciliations FORCE ROW LEVEL SECURITY;
CREATE POLICY timekeeping_payroll_reconciliation_scope ON timekeeping.payroll_time_reconciliations
  USING (organization_id = NULLIF(current_setting('app.organization_id', true), '')::uuid)
  WITH CHECK (organization_id = NULLIF(current_setting('app.organization_id', true), '')::uuid);
GRANT SELECT, INSERT ON timekeeping.payroll_time_reconciliations TO wyatt_app;
