CREATE TABLE commerce.failed_delivery_attempts (
  organization_id uuid NOT NULL,
  id uuid NOT NULL,
  order_id uuid NOT NULL,
  reason text NOT NULL CHECK (length(btrim(reason)) > 0),
  next_action text NOT NULL CHECK (length(btrim(next_action)) > 0),
  reported_at timestamptz NOT NULL,
  reported_by text NOT NULL,
  PRIMARY KEY (organization_id, id),
  FOREIGN KEY (organization_id, order_id)
    REFERENCES commerce.confirmed_orders (organization_id, id) ON DELETE CASCADE
);

CREATE INDEX failed_delivery_attempts_order ON commerce.failed_delivery_attempts (organization_id, order_id, reported_at);

ALTER TABLE commerce.failed_delivery_attempts ENABLE ROW LEVEL SECURITY;
ALTER TABLE commerce.failed_delivery_attempts FORCE ROW LEVEL SECURITY;
CREATE POLICY failed_delivery_attempts_scope ON commerce.failed_delivery_attempts
  USING (organization_id = nullif(current_setting('app.organization_id', true), '')::uuid);

GRANT SELECT, INSERT ON commerce.failed_delivery_attempts TO wyatt_app;
