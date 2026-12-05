CREATE TABLE procurement.stock_count_discrepancies (
  organization_id uuid NOT NULL,
  count_reference text NOT NULL CHECK (length(btrim(count_reference)) > 0),
  order_reference text NOT NULL,
  counted_quantity bigint NOT NULL CHECK (counted_quantity BETWEEN 0 AND 9007199254740991),
  recorded_stock_quantity numeric NOT NULL CHECK (
    recorded_stock_quantity >= 0 AND recorded_stock_quantity = trunc(recorded_stock_quantity)
  ),
  reported_by text NOT NULL,
  reported_at timestamptz NOT NULL,
  PRIMARY KEY (organization_id, count_reference),
  FOREIGN KEY (organization_id, order_reference)
    REFERENCES procurement.purchase_orders_for_receiving(organization_id, order_reference) ON DELETE CASCADE,
  CHECK (counted_quantity <> recorded_stock_quantity)
);

ALTER TABLE procurement.stock_count_discrepancies ENABLE ROW LEVEL SECURITY;
ALTER TABLE procurement.stock_count_discrepancies FORCE ROW LEVEL SECURITY;
CREATE POLICY procurement_stock_count_discrepancy_scope ON procurement.stock_count_discrepancies
  USING (organization_id = NULLIF(current_setting('app.organization_id', true), '')::uuid)
  WITH CHECK (organization_id = NULLIF(current_setting('app.organization_id', true), '')::uuid);
GRANT SELECT, INSERT ON procurement.stock_count_discrepancies TO wyatt_app;
