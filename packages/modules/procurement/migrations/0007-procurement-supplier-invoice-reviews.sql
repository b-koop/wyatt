CREATE TABLE procurement.supplier_invoice_reviews (
  organization_id uuid NOT NULL REFERENCES organization.workspaces(organization_id) ON DELETE CASCADE,
  id uuid NOT NULL,
  purchase_order_reference text NOT NULL CHECK (length(btrim(purchase_order_reference)) > 0),
  sources jsonb NOT NULL CHECK (jsonb_typeof(sources) = 'object'),
  reviewed_by text NOT NULL,
  reviewed_at timestamptz NOT NULL,
  PRIMARY KEY (organization_id, id)
);

ALTER TABLE procurement.supplier_invoice_reviews ENABLE ROW LEVEL SECURITY;
ALTER TABLE procurement.supplier_invoice_reviews FORCE ROW LEVEL SECURITY;

CREATE POLICY procurement_supplier_invoice_review_scope ON procurement.supplier_invoice_reviews
  USING (organization_id = NULLIF(current_setting('app.organization_id', true), '')::uuid)
  WITH CHECK (organization_id = NULLIF(current_setting('app.organization_id', true), '')::uuid);

GRANT SELECT, INSERT ON procurement.supplier_invoice_reviews TO wyatt_app;
