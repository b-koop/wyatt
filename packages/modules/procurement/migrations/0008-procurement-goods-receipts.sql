CREATE TABLE procurement.purchase_orders_for_receiving (
  organization_id uuid NOT NULL REFERENCES organization.workspaces(organization_id) ON DELETE CASCADE,
  order_reference text NOT NULL CHECK (length(btrim(order_reference)) > 0),
  item_reference text NOT NULL CHECK (length(btrim(item_reference)) > 0),
  ordered_quantity bigint NOT NULL CHECK (ordered_quantity BETWEEN 1 AND 9007199254740991),
  PRIMARY KEY (organization_id, order_reference)
);

CREATE TABLE procurement.goods_receipts (
  organization_id uuid NOT NULL,
  order_reference text NOT NULL,
  receipt_reference text NOT NULL CHECK (length(btrim(receipt_reference)) > 0),
  accepted_quantity bigint NOT NULL CHECK (accepted_quantity BETWEEN 1 AND 9007199254740991),
  received_by text NOT NULL,
  received_at timestamptz NOT NULL,
  PRIMARY KEY (organization_id, receipt_reference),
  FOREIGN KEY (organization_id, order_reference)
    REFERENCES procurement.purchase_orders_for_receiving(organization_id, order_reference) ON DELETE CASCADE
);

CREATE INDEX procurement_goods_receipts_order_idx ON procurement.goods_receipts (organization_id, order_reference);
CREATE INDEX procurement_receiving_orders_item_idx ON procurement.purchase_orders_for_receiving (organization_id, item_reference);

ALTER TABLE procurement.purchase_orders_for_receiving ENABLE ROW LEVEL SECURITY;
ALTER TABLE procurement.purchase_orders_for_receiving FORCE ROW LEVEL SECURITY;
CREATE POLICY procurement_receiving_order_scope ON procurement.purchase_orders_for_receiving
  USING (organization_id = NULLIF(current_setting('app.organization_id', true), '')::uuid)
  WITH CHECK (organization_id = NULLIF(current_setting('app.organization_id', true), '')::uuid);

ALTER TABLE procurement.goods_receipts ENABLE ROW LEVEL SECURITY;
ALTER TABLE procurement.goods_receipts FORCE ROW LEVEL SECURITY;
CREATE POLICY procurement_goods_receipt_scope ON procurement.goods_receipts
  USING (organization_id = NULLIF(current_setting('app.organization_id', true), '')::uuid)
  WITH CHECK (organization_id = NULLIF(current_setting('app.organization_id', true), '')::uuid);

GRANT SELECT, INSERT ON procurement.purchase_orders_for_receiving, procurement.goods_receipts TO wyatt_app;
