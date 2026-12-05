CREATE TABLE commerce.offering_reviews (
  organization_id uuid NOT NULL,
  id uuid NOT NULL,
  offer_id uuid NOT NULL,
  customer_feedback text NOT NULL CHECK (length(btrim(customer_feedback)) > 0),
  delivery_outcomes text NOT NULL CHECK (length(btrim(delivery_outcomes)) > 0),
  collected_at timestamptz NOT NULL,
  collected_by text NOT NULL,
  PRIMARY KEY (organization_id, id),
  FOREIGN KEY (organization_id, offer_id)
    REFERENCES commerce.order_offers (organization_id, id) ON DELETE CASCADE
);

CREATE TABLE commerce.offering_review_decisions (
  organization_id uuid NOT NULL,
  review_id uuid NOT NULL,
  outcome text NOT NULL CHECK (outcome IN ('retain', 'change', 'retire')),
  decided_at timestamptz NOT NULL,
  decided_by text NOT NULL,
  PRIMARY KEY (organization_id, review_id),
  FOREIGN KEY (organization_id, review_id)
    REFERENCES commerce.offering_reviews (organization_id, id) ON DELETE CASCADE
);

ALTER TABLE commerce.offering_reviews ENABLE ROW LEVEL SECURITY;
ALTER TABLE commerce.offering_reviews FORCE ROW LEVEL SECURITY;
CREATE POLICY offering_reviews_scope ON commerce.offering_reviews
  USING (organization_id = nullif(current_setting('app.organization_id', true), '')::uuid);

ALTER TABLE commerce.offering_review_decisions ENABLE ROW LEVEL SECURITY;
ALTER TABLE commerce.offering_review_decisions FORCE ROW LEVEL SECURITY;
CREATE POLICY offering_review_decisions_scope ON commerce.offering_review_decisions
  USING (organization_id = nullif(current_setting('app.organization_id', true), '')::uuid);

GRANT SELECT, INSERT ON commerce.offering_reviews, commerce.offering_review_decisions TO wyatt_app;
