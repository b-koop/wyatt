CREATE SCHEMA IF NOT EXISTS finance;

CREATE TABLE finance.expense_claims (
  organization_id uuid NOT NULL REFERENCES organization.workspaces(organization_id) ON DELETE CASCADE,
  id uuid NOT NULL,
  employee_principal_id text NOT NULL CHECK (length(btrim(employee_principal_id)) > 0),
  amount numeric NOT NULL CHECK (amount > 0),
  transaction_date date NOT NULL,
  currency text NOT NULL CHECK (length(btrim(currency)) > 0 AND currency !~ '[[:cntrl:]]'),
  purpose text NOT NULL CHECK (length(btrim(purpose)) > 0 AND purpose !~ '[[:cntrl:]]'),
  receipt_reference text CHECK (receipt_reference IS NULL OR (length(btrim(receipt_reference)) > 0 AND receipt_reference !~ '[[:cntrl:]]')),
  review_status text NOT NULL CHECK (review_status = 'pending_review'),
  submitted_at timestamptz NOT NULL,
  PRIMARY KEY (organization_id, id)
);

ALTER TABLE finance.expense_claims ENABLE ROW LEVEL SECURITY;
ALTER TABLE finance.expense_claims FORCE ROW LEVEL SECURITY;

CREATE POLICY finance_expense_claims_tenant_scope ON finance.expense_claims
  USING (organization_id = NULLIF(current_setting('app.organization_id', true), '')::uuid)
  WITH CHECK (organization_id = NULLIF(current_setting('app.organization_id', true), '')::uuid);

GRANT USAGE ON SCHEMA finance TO wyatt_app;
GRANT SELECT, INSERT ON finance.expense_claims TO wyatt_app;
