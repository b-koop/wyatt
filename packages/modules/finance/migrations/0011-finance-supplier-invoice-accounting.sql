CREATE TABLE finance.approved_supplier_invoices (
  organization_id uuid NOT NULL REFERENCES organization.workspaces(organization_id) ON DELETE CASCADE,
  id uuid NOT NULL,
  invoice_reference text NOT NULL CHECK (length(btrim(invoice_reference)) > 0),
  supplier_reference text NOT NULL CHECK (length(btrim(supplier_reference)) > 0),
  review_reference text NOT NULL CHECK (length(btrim(review_reference)) > 0),
  approved_by text NOT NULL,
  approved_at timestamptz NOT NULL,
  PRIMARY KEY (organization_id, id),
  UNIQUE (organization_id, supplier_reference, invoice_reference)
);

CREATE TABLE finance.supplier_invoice_accounting (
  organization_id uuid NOT NULL,
  invoice_id uuid NOT NULL,
  account_code text NOT NULL CHECK (length(btrim(account_code)) > 0),
  recorded_by text NOT NULL,
  recorded_at timestamptz NOT NULL,
  PRIMARY KEY (organization_id, invoice_id),
  FOREIGN KEY (organization_id, invoice_id)
    REFERENCES finance.approved_supplier_invoices(organization_id, id) ON DELETE CASCADE
);

ALTER TABLE finance.approved_supplier_invoices ENABLE ROW LEVEL SECURITY;
ALTER TABLE finance.approved_supplier_invoices FORCE ROW LEVEL SECURITY;
CREATE POLICY finance_approved_supplier_invoice_scope ON finance.approved_supplier_invoices
  USING (organization_id = NULLIF(current_setting('app.organization_id', true), '')::uuid)
  WITH CHECK (organization_id = NULLIF(current_setting('app.organization_id', true), '')::uuid);

ALTER TABLE finance.supplier_invoice_accounting ENABLE ROW LEVEL SECURITY;
ALTER TABLE finance.supplier_invoice_accounting FORCE ROW LEVEL SECURITY;
CREATE POLICY finance_supplier_invoice_accounting_scope ON finance.supplier_invoice_accounting
  USING (organization_id = NULLIF(current_setting('app.organization_id', true), '')::uuid)
  WITH CHECK (organization_id = NULLIF(current_setting('app.organization_id', true), '')::uuid);

GRANT SELECT, INSERT ON finance.approved_supplier_invoices, finance.supplier_invoice_accounting TO wyatt_app;
