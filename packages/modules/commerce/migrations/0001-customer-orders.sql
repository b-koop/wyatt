CREATE SCHEMA IF NOT EXISTS commerce;

CREATE TABLE commerce.order_offers (
  organization_id uuid NOT NULL REFERENCES organization.workspaces(organization_id) ON DELETE CASCADE,
  id uuid NOT NULL,
  product text NOT NULL,
  available_quantity integer NOT NULL CHECK (available_quantity >= 0),
  unit_price_minor bigint NOT NULL CHECK (unit_price_minor BETWEEN 1 AND 9007199254740991),
  currency text NOT NULL CHECK (currency ~ '^[A-Z]{3}$'),
  delivery_date date NOT NULL,
  published_at timestamptz NOT NULL,
  published_by text NOT NULL,
  PRIMARY KEY (organization_id, id)
);

CREATE TABLE commerce.confirmed_orders (
  organization_id uuid NOT NULL,
  id uuid NOT NULL,
  offer_id uuid NOT NULL,
  customer_principal_id text NOT NULL,
  quantity integer NOT NULL CHECK (quantity > 0),
  confirmed_at timestamptz NOT NULL,
  confirmed_by text NOT NULL,
  PRIMARY KEY (organization_id, id),
  FOREIGN KEY (organization_id, offer_id)
    REFERENCES commerce.order_offers (organization_id, id) ON DELETE CASCADE
);

ALTER TABLE commerce.order_offers ENABLE ROW LEVEL SECURITY;
ALTER TABLE commerce.order_offers FORCE ROW LEVEL SECURITY;
CREATE POLICY order_offers_scope ON commerce.order_offers
  USING (organization_id = nullif(current_setting('app.organization_id', true), '')::uuid);

ALTER TABLE commerce.confirmed_orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE commerce.confirmed_orders FORCE ROW LEVEL SECURITY;
CREATE POLICY confirmed_orders_scope ON commerce.confirmed_orders
  USING (organization_id = nullif(current_setting('app.organization_id', true), '')::uuid);

GRANT USAGE ON SCHEMA commerce TO wyatt_app;
GRANT SELECT, INSERT ON commerce.order_offers, commerce.confirmed_orders TO wyatt_app;
GRANT UPDATE (available_quantity) ON commerce.order_offers TO wyatt_app;
