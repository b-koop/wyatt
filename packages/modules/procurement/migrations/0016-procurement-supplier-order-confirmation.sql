CREATE TABLE procurement.supplier_orders (
  organization_id uuid NOT NULL,
  order_reference text NOT NULL,
  supplier_principal_id text NOT NULL CHECK (length(btrim(supplier_principal_id)) > 0),
  assigned_by text NOT NULL,
  assigned_at timestamptz NOT NULL,
  delivery_date date,
  confirmed_at timestamptz,
  PRIMARY KEY (organization_id, order_reference),
  FOREIGN KEY (organization_id, order_reference)
    REFERENCES procurement.purchase_orders_for_receiving(organization_id, order_reference) ON DELETE CASCADE,
  CHECK ((delivery_date IS NULL) = (confirmed_at IS NULL)),
  CHECK (confirmed_at IS NULL OR confirmed_at >= assigned_at),
  CHECK (delivery_date IS NULL OR delivery_date >= (confirmed_at AT TIME ZONE 'UTC')::date)
);

ALTER TABLE procurement.supplier_orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE procurement.supplier_orders FORCE ROW LEVEL SECURITY;
CREATE POLICY procurement_supplier_order_scope ON procurement.supplier_orders
  USING (organization_id = NULLIF(current_setting('app.organization_id', true), '')::uuid)
  WITH CHECK (organization_id = NULLIF(current_setting('app.organization_id', true), '')::uuid);
GRANT SELECT, INSERT ON procurement.supplier_orders TO wyatt_app;
GRANT UPDATE (delivery_date, confirmed_at) ON procurement.supplier_orders TO wyatt_app;
