CREATE TABLE commerce.customer_order_change_requests (
  organization_id uuid NOT NULL,
  id uuid NOT NULL,
  order_id uuid NOT NULL,
  requested_quantity integer CHECK (requested_quantity > 0),
  requested_delivery_date date,
  requested_at timestamptz NOT NULL,
  requested_by text NOT NULL,
  PRIMARY KEY (organization_id, id),
  FOREIGN KEY (organization_id, order_id)
    REFERENCES commerce.confirmed_orders (organization_id, id) ON DELETE CASCADE,
  CHECK (requested_quantity IS NOT NULL OR requested_delivery_date IS NOT NULL)
);

ALTER TABLE commerce.customer_order_change_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE commerce.customer_order_change_requests FORCE ROW LEVEL SECURITY;
CREATE POLICY customer_order_change_requests_scope ON commerce.customer_order_change_requests
  USING (organization_id = nullif(current_setting('app.organization_id', true), '')::uuid);

GRANT SELECT, INSERT ON commerce.customer_order_change_requests TO wyatt_app;
