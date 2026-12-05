CREATE TABLE finance.contractor_invoice_returns (
  organization_id uuid NOT NULL,
  invoice_id uuid NOT NULL,
  reviewer_principal_id text NOT NULL CHECK (length(btrim(reviewer_principal_id)) > 0),
  reason text NOT NULL CHECK (length(btrim(reason)) > 0 AND reason !~ '[[:cntrl:]]'),
  decided_at timestamptz NOT NULL,
  PRIMARY KEY (organization_id, invoice_id),
  FOREIGN KEY (organization_id, invoice_id) REFERENCES finance.contractor_invoices(organization_id, id) ON DELETE CASCADE
);

CREATE TABLE finance.contractor_invoice_corrections (
  organization_id uuid NOT NULL,
  invoice_id uuid NOT NULL,
  work_description text NOT NULL CHECK (length(btrim(work_description)) > 0 AND work_description !~ '[[:cntrl:]]'),
  amount_minor bigint NOT NULL CHECK (amount_minor BETWEEN 1 AND 9007199254740991),
  submitted_at timestamptz NOT NULL,
  PRIMARY KEY (organization_id, invoice_id),
  FOREIGN KEY (organization_id, invoice_id) REFERENCES finance.contractor_invoice_returns(organization_id, invoice_id) ON DELETE CASCADE
);

ALTER TABLE finance.contractor_invoice_returns ENABLE ROW LEVEL SECURITY;
ALTER TABLE finance.contractor_invoice_returns FORCE ROW LEVEL SECURITY;
CREATE POLICY finance_contractor_invoice_return_scope ON finance.contractor_invoice_returns
  USING (organization_id = NULLIF(current_setting('app.organization_id', true), '')::uuid)
  WITH CHECK (organization_id = NULLIF(current_setting('app.organization_id', true), '')::uuid);
GRANT SELECT, INSERT ON finance.contractor_invoice_returns TO wyatt_app;

ALTER TABLE finance.contractor_invoice_corrections ENABLE ROW LEVEL SECURITY;
ALTER TABLE finance.contractor_invoice_corrections FORCE ROW LEVEL SECURITY;
CREATE POLICY finance_contractor_invoice_correction_scope ON finance.contractor_invoice_corrections
  USING (organization_id = NULLIF(current_setting('app.organization_id', true), '')::uuid)
  WITH CHECK (organization_id = NULLIF(current_setting('app.organization_id', true), '')::uuid);
GRANT SELECT, INSERT ON finance.contractor_invoice_corrections TO wyatt_app;
