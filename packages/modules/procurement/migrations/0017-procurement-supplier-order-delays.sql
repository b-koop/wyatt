CREATE TABLE procurement.supplier_order_delays (
  organization_id uuid NOT NULL,
  order_reference text NOT NULL,
  revised_delivery_date date NOT NULL,
  reported_at timestamptz NOT NULL,
  PRIMARY KEY (organization_id, order_reference, revised_delivery_date),
  FOREIGN KEY (organization_id, order_reference)
    REFERENCES procurement.supplier_orders(organization_id, order_reference) ON DELETE CASCADE,
  CHECK (revised_delivery_date >= (reported_at AT TIME ZONE 'UTC')::date)
);

ALTER TABLE procurement.supplier_order_delays ENABLE ROW LEVEL SECURITY;
ALTER TABLE procurement.supplier_order_delays FORCE ROW LEVEL SECURITY;
CREATE POLICY procurement_supplier_order_delay_scope ON procurement.supplier_order_delays
  USING (organization_id = NULLIF(current_setting('app.organization_id', true), '')::uuid)
  WITH CHECK (organization_id = NULLIF(current_setting('app.organization_id', true), '')::uuid);
GRANT SELECT, INSERT ON procurement.supplier_order_delays TO wyatt_app;
