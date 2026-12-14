CREATE TABLE commerce.customer_order_change_approvals (
  organization_id uuid NOT NULL,
  request_id uuid NOT NULL,
  approved_at timestamptz NOT NULL,
  approved_by text NOT NULL,
  PRIMARY KEY (organization_id, request_id),
  FOREIGN KEY (organization_id, request_id)
    REFERENCES commerce.customer_order_change_requests (organization_id, id) ON DELETE CASCADE
);

CREATE TABLE commerce.applied_customer_order_changes (
  organization_id uuid NOT NULL,
  request_id uuid NOT NULL,
  revision bigint GENERATED ALWAYS AS IDENTITY,
  superseded_quantity integer NOT NULL CHECK (superseded_quantity > 0),
  superseded_delivery_date date NOT NULL,
  revised_quantity integer NOT NULL CHECK (revised_quantity > 0),
  revised_delivery_date date NOT NULL,
  applied_at timestamptz NOT NULL,
  applied_by text NOT NULL,
  PRIMARY KEY (organization_id, request_id),
  FOREIGN KEY (organization_id, request_id)
    REFERENCES commerce.customer_order_change_approvals (organization_id, request_id) ON DELETE CASCADE
);

CREATE INDEX customer_order_change_requests_order ON commerce.customer_order_change_requests (organization_id, order_id);

ALTER TABLE commerce.customer_order_change_approvals ENABLE ROW LEVEL SECURITY;
ALTER TABLE commerce.customer_order_change_approvals FORCE ROW LEVEL SECURITY;
CREATE POLICY customer_order_change_approvals_scope ON commerce.customer_order_change_approvals
  USING (organization_id = nullif(current_setting('app.organization_id', true), '')::uuid);

ALTER TABLE commerce.applied_customer_order_changes ENABLE ROW LEVEL SECURITY;
ALTER TABLE commerce.applied_customer_order_changes FORCE ROW LEVEL SECURITY;
CREATE POLICY applied_customer_order_changes_scope ON commerce.applied_customer_order_changes
  USING (organization_id = nullif(current_setting('app.organization_id', true), '')::uuid);

GRANT SELECT, INSERT ON commerce.customer_order_change_approvals, commerce.applied_customer_order_changes TO wyatt_app;
