CREATE TABLE procurement.delivered_goods_invoices (
  organization_id uuid NOT NULL,
  id uuid NOT NULL,
  supplier_principal_id text NOT NULL CHECK (length(btrim(supplier_principal_id)) > 0),
  receipt_reference text NOT NULL,
  invoice_reference text NOT NULL CHECK (length(btrim(invoice_reference)) > 0),
  invoiced_quantity bigint NOT NULL CHECK (invoiced_quantity BETWEEN 1 AND 9007199254740991),
  amount_minor bigint NOT NULL CHECK (amount_minor BETWEEN 1 AND 9007199254740991),
  currency text NOT NULL CHECK (currency ~ '^[A-Z]{3}$'),
  submitted_at timestamptz NOT NULL,
  PRIMARY KEY (organization_id, id),
  UNIQUE (organization_id, supplier_principal_id, invoice_reference),
  FOREIGN KEY (organization_id, receipt_reference)
    REFERENCES procurement.goods_receipts(organization_id, receipt_reference) ON DELETE CASCADE
);

CREATE INDEX procurement_delivered_goods_invoices_receipt_idx
  ON procurement.delivered_goods_invoices (organization_id, receipt_reference);

ALTER TABLE procurement.delivered_goods_invoices ENABLE ROW LEVEL SECURITY;
ALTER TABLE procurement.delivered_goods_invoices FORCE ROW LEVEL SECURITY;
CREATE POLICY procurement_delivered_goods_invoice_scope ON procurement.delivered_goods_invoices
  USING (organization_id = NULLIF(current_setting('app.organization_id', true), '')::uuid)
  WITH CHECK (organization_id = NULLIF(current_setting('app.organization_id', true), '')::uuid);
GRANT SELECT, INSERT ON procurement.delivered_goods_invoices TO wyatt_app;
