CREATE TABLE commerce.order_fulfillment_starts (
  organization_id uuid NOT NULL,
  order_id uuid NOT NULL,
  started_at timestamptz NOT NULL,
  started_by text NOT NULL,
  PRIMARY KEY (organization_id, order_id),
  FOREIGN KEY (organization_id, order_id)
    REFERENCES commerce.confirmed_orders (organization_id, id) ON DELETE CASCADE
);

ALTER TABLE commerce.order_fulfillment_starts ENABLE ROW LEVEL SECURITY;
ALTER TABLE commerce.order_fulfillment_starts FORCE ROW LEVEL SECURITY;
CREATE POLICY order_fulfillment_starts_scope ON commerce.order_fulfillment_starts
  USING (organization_id = nullif(current_setting('app.organization_id', true), '')::uuid);

GRANT SELECT, INSERT ON commerce.order_fulfillment_starts TO wyatt_app;
