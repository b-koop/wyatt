CREATE TABLE commerce.order_capacity_constraints (
  organization_id uuid NOT NULL,
  order_id uuid NOT NULL,
  reason text NOT NULL CHECK (length(btrim(reason)) > 0),
  proposed_delivery_date date,
  reported_at timestamptz NOT NULL,
  reported_by text NOT NULL,
  PRIMARY KEY (organization_id, order_id),
  FOREIGN KEY (organization_id, order_id)
    REFERENCES commerce.confirmed_orders (organization_id, id) ON DELETE CASCADE
);

ALTER TABLE commerce.order_capacity_constraints ENABLE ROW LEVEL SECURITY;
ALTER TABLE commerce.order_capacity_constraints FORCE ROW LEVEL SECURITY;
CREATE POLICY order_capacity_constraints_scope ON commerce.order_capacity_constraints
  USING (organization_id = nullif(current_setting('app.organization_id', true), '')::uuid);

GRANT SELECT, INSERT ON commerce.order_capacity_constraints TO wyatt_app;
