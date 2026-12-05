CREATE TABLE procurement.supplier_delivery_failures (
  organization_id uuid NOT NULL,
  failure_reference text NOT NULL CHECK (length(btrim(failure_reference)) > 0),
  order_reference text NOT NULL,
  supplier_id uuid NOT NULL,
  agreed_delivery_date date NOT NULL,
  operational_impact text NOT NULL CHECK (length(btrim(operational_impact)) > 0),
  supplier_response text NOT NULL CHECK (length(btrim(supplier_response)) > 0),
  recorded_by text NOT NULL,
  recorded_at timestamptz NOT NULL,
  PRIMARY KEY (organization_id, failure_reference),
  FOREIGN KEY (organization_id, order_reference)
    REFERENCES procurement.purchase_orders_for_receiving(organization_id, order_reference) ON DELETE CASCADE,
  FOREIGN KEY (organization_id, supplier_id)
    REFERENCES procurement.supplier_proposals(organization_id, id) ON DELETE CASCADE,
  CHECK (agreed_delivery_date < (recorded_at AT TIME ZONE 'UTC')::date)
);

ALTER TABLE procurement.supplier_delivery_failures ENABLE ROW LEVEL SECURITY;
ALTER TABLE procurement.supplier_delivery_failures FORCE ROW LEVEL SECURITY;
CREATE POLICY procurement_supplier_delivery_failure_scope ON procurement.supplier_delivery_failures
  USING (organization_id = NULLIF(current_setting('app.organization_id', true), '')::uuid)
  WITH CHECK (organization_id = NULLIF(current_setting('app.organization_id', true), '')::uuid);
GRANT SELECT, INSERT ON procurement.supplier_delivery_failures TO wyatt_app;
