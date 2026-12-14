CREATE TABLE commerce.delivery_support_owners (
  organization_id uuid NOT NULL,
  order_id uuid NOT NULL,
  support_owner_principal_id text NOT NULL CHECK (length(btrim(support_owner_principal_id)) > 0),
  assigned_at timestamptz NOT NULL,
  assigned_by text NOT NULL,
  PRIMARY KEY (organization_id, order_id),
  FOREIGN KEY (organization_id, order_id)
    REFERENCES commerce.confirmed_orders (organization_id, id) ON DELETE CASCADE
);

CREATE TABLE commerce.delivery_support_requests (
  organization_id uuid NOT NULL,
  id uuid NOT NULL,
  order_id uuid NOT NULL,
  message text NOT NULL CHECK (length(btrim(message)) > 0),
  submitted_at timestamptz NOT NULL,
  submitted_by text NOT NULL,
  PRIMARY KEY (organization_id, id),
  FOREIGN KEY (organization_id, order_id)
    REFERENCES commerce.delivery_support_owners (organization_id, order_id) ON DELETE CASCADE
);

ALTER TABLE commerce.delivery_support_owners ENABLE ROW LEVEL SECURITY;
ALTER TABLE commerce.delivery_support_owners FORCE ROW LEVEL SECURITY;
CREATE POLICY delivery_support_owners_scope ON commerce.delivery_support_owners
  USING (organization_id = nullif(current_setting('app.organization_id', true), '')::uuid);

ALTER TABLE commerce.delivery_support_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE commerce.delivery_support_requests FORCE ROW LEVEL SECURITY;
CREATE POLICY delivery_support_requests_scope ON commerce.delivery_support_requests
  USING (organization_id = nullif(current_setting('app.organization_id', true), '')::uuid);

GRANT SELECT, INSERT ON commerce.delivery_support_owners, commerce.delivery_support_requests TO wyatt_app;
