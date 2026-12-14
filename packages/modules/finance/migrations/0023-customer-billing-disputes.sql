CREATE TABLE finance.issued_customer_invoices (
  organization_id uuid NOT NULL,
  invoice_reference text NOT NULL,
  completion_id uuid NOT NULL,
  customer_principal_id text NOT NULL,
  amount_minor bigint NOT NULL CHECK (amount_minor BETWEEN 1 AND 9007199254740991),
  currency text NOT NULL CHECK (currency ~ '^[A-Z]{3}$'),
  recorded_at timestamptz NOT NULL,
  recorded_by text NOT NULL,
  PRIMARY KEY (organization_id, invoice_reference),
  FOREIGN KEY (organization_id, completion_id)
    REFERENCES finance.delivery_billing_handoffs (organization_id, completion_id)
);

CREATE TABLE finance.customer_billing_disputes (
  organization_id uuid NOT NULL,
  id uuid NOT NULL,
  invoice_reference text NOT NULL,
  reason text NOT NULL,
  disputed_amount_minor bigint NOT NULL CHECK (disputed_amount_minor BETWEEN 1 AND 9007199254740991),
  submitted_at timestamptz NOT NULL,
  submitted_by text NOT NULL,
  PRIMARY KEY (organization_id, id),
  FOREIGN KEY (organization_id, invoice_reference)
    REFERENCES finance.issued_customer_invoices (organization_id, invoice_reference)
);

ALTER TABLE finance.issued_customer_invoices ENABLE ROW LEVEL SECURITY;
ALTER TABLE finance.issued_customer_invoices FORCE ROW LEVEL SECURITY;
CREATE POLICY issued_customer_invoices_scope ON finance.issued_customer_invoices
  USING (organization_id = nullif(current_setting('app.organization_id', true), '')::uuid);

ALTER TABLE finance.customer_billing_disputes ENABLE ROW LEVEL SECURITY;
ALTER TABLE finance.customer_billing_disputes FORCE ROW LEVEL SECURITY;
CREATE POLICY customer_billing_disputes_scope ON finance.customer_billing_disputes
  USING (organization_id = nullif(current_setting('app.organization_id', true), '')::uuid);

GRANT SELECT, INSERT ON finance.issued_customer_invoices, finance.customer_billing_disputes TO wyatt_app;
