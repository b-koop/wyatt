CREATE TABLE finance.contractor_invoices (
  organization_id uuid NOT NULL REFERENCES organization.workspaces(organization_id) ON DELETE CASCADE,
  id uuid NOT NULL,
  contractor_principal_id text NOT NULL CHECK (length(btrim(contractor_principal_id)) > 0),
  invoice_reference text NOT NULL CHECK (length(btrim(invoice_reference)) > 0 AND invoice_reference !~ '[[:cntrl:]]'),
  agreement_reference text NOT NULL CHECK (length(btrim(agreement_reference)) > 0 AND agreement_reference !~ '[[:cntrl:]]'),
  work_description text NOT NULL CHECK (length(btrim(work_description)) > 0 AND work_description !~ '[[:cntrl:]]'),
  amount_minor bigint NOT NULL CHECK (amount_minor BETWEEN 1 AND 9007199254740991),
  currency text NOT NULL CHECK (currency ~ '^[A-Z]{3}$'),
  status text NOT NULL CHECK (status = 'pending_review'),
  received_at timestamptz NOT NULL,
  PRIMARY KEY (organization_id, id),
  UNIQUE (organization_id, contractor_principal_id, invoice_reference)
);

ALTER TABLE finance.contractor_invoices ENABLE ROW LEVEL SECURITY;
ALTER TABLE finance.contractor_invoices FORCE ROW LEVEL SECURITY;
CREATE POLICY finance_contractor_invoice_scope ON finance.contractor_invoices
  USING (organization_id = NULLIF(current_setting('app.organization_id', true), '')::uuid)
  WITH CHECK (organization_id = NULLIF(current_setting('app.organization_id', true), '')::uuid);
GRANT SELECT, INSERT ON finance.contractor_invoices TO wyatt_app;
