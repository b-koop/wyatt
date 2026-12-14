CREATE TABLE finance.contractor_invoice_approvals (
  organization_id uuid NOT NULL,
  invoice_id uuid NOT NULL,
  reviewer_principal_id text NOT NULL CHECK (length(btrim(reviewer_principal_id)) > 0),
  approved_at timestamptz NOT NULL,
  PRIMARY KEY (organization_id, invoice_id),
  FOREIGN KEY (organization_id, invoice_id)
    REFERENCES finance.contractor_invoices(organization_id, id) ON DELETE CASCADE
);

CREATE TABLE finance.contractor_invoice_payment_rejections (
  organization_id uuid NOT NULL,
  invoice_id uuid NOT NULL,
  recorder_principal_id text NOT NULL CHECK (length(btrim(recorder_principal_id)) > 0),
  next_action text CHECK (length(btrim(next_action)) > 0 AND next_action !~ '[[:cntrl:]]'),
  recorded_at timestamptz NOT NULL,
  PRIMARY KEY (organization_id, invoice_id),
  FOREIGN KEY (organization_id, invoice_id)
    REFERENCES finance.contractor_invoice_approvals(organization_id, invoice_id) ON DELETE CASCADE
);

ALTER TABLE finance.contractor_invoice_approvals ENABLE ROW LEVEL SECURITY;
ALTER TABLE finance.contractor_invoice_approvals FORCE ROW LEVEL SECURITY;
CREATE POLICY finance_contractor_invoice_approval_scope ON finance.contractor_invoice_approvals
  USING (organization_id = NULLIF(current_setting('app.organization_id', true), '')::uuid)
  WITH CHECK (organization_id = NULLIF(current_setting('app.organization_id', true), '')::uuid);
GRANT SELECT, INSERT ON finance.contractor_invoice_approvals TO wyatt_app;

ALTER TABLE finance.contractor_invoice_payment_rejections ENABLE ROW LEVEL SECURITY;
ALTER TABLE finance.contractor_invoice_payment_rejections FORCE ROW LEVEL SECURITY;
CREATE POLICY finance_contractor_invoice_payment_rejection_scope ON finance.contractor_invoice_payment_rejections
  USING (organization_id = NULLIF(current_setting('app.organization_id', true), '')::uuid)
  WITH CHECK (organization_id = NULLIF(current_setting('app.organization_id', true), '')::uuid);
GRANT SELECT, INSERT ON finance.contractor_invoice_payment_rejections TO wyatt_app;
