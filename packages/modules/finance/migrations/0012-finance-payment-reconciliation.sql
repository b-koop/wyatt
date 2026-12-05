CREATE TABLE finance.payment_reconciliations (
  organization_id uuid NOT NULL REFERENCES organization.workspaces(organization_id) ON DELETE CASCADE,
  id uuid NOT NULL,
  period_start date NOT NULL,
  period_end date NOT NULL CHECK (period_end >= period_start),
  payments jsonb NOT NULL CHECK (jsonb_typeof(payments) = 'array'),
  accounting jsonb NOT NULL CHECK (jsonb_typeof(accounting) = 'array'),
  reconciled_at timestamptz,
  reconciled_by text,
  CHECK ((reconciled_at IS NULL) = (reconciled_by IS NULL)),
  PRIMARY KEY (organization_id, id)
);

ALTER TABLE finance.payment_reconciliations ENABLE ROW LEVEL SECURITY;
ALTER TABLE finance.payment_reconciliations FORCE ROW LEVEL SECURITY;
CREATE POLICY finance_payment_reconciliation_scope ON finance.payment_reconciliations
  USING (organization_id = NULLIF(current_setting('app.organization_id', true), '')::uuid)
  WITH CHECK (organization_id = NULLIF(current_setting('app.organization_id', true), '')::uuid);
GRANT SELECT, INSERT ON finance.payment_reconciliations TO wyatt_app;
GRANT UPDATE (reconciled_at, reconciled_by) ON finance.payment_reconciliations TO wyatt_app;
