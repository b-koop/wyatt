ALTER TABLE commerce.order_offers ADD COLUMN description text CHECK (length(btrim(description)) > 0);

CREATE TABLE commerce.offering_description_approvals (
  organization_id uuid NOT NULL,
  id uuid NOT NULL,
  offer_id uuid NOT NULL,
  description text NOT NULL CHECK (length(btrim(description)) > 0),
  effective_date date NOT NULL,
  approved_at timestamptz NOT NULL,
  approved_by text NOT NULL,
  PRIMARY KEY (organization_id, id),
  FOREIGN KEY (organization_id, offer_id)
    REFERENCES commerce.order_offers (organization_id, id) ON DELETE CASCADE
);
CREATE INDEX offering_description_approvals_offer ON commerce.offering_description_approvals (organization_id, offer_id);

CREATE TABLE commerce.published_offering_descriptions (
  organization_id uuid NOT NULL,
  revision_id uuid NOT NULL,
  publication_order bigint GENERATED ALWAYS AS IDENTITY,
  published_at timestamptz NOT NULL,
  published_by text NOT NULL,
  PRIMARY KEY (organization_id, revision_id),
  FOREIGN KEY (organization_id, revision_id)
    REFERENCES commerce.offering_description_approvals (organization_id, id) ON DELETE CASCADE
);

ALTER TABLE commerce.offering_description_approvals ENABLE ROW LEVEL SECURITY;
ALTER TABLE commerce.offering_description_approvals FORCE ROW LEVEL SECURITY;
CREATE POLICY offering_description_approvals_scope ON commerce.offering_description_approvals
  USING (organization_id = nullif(current_setting('app.organization_id', true), '')::uuid);

ALTER TABLE commerce.published_offering_descriptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE commerce.published_offering_descriptions FORCE ROW LEVEL SECURITY;
CREATE POLICY published_offering_descriptions_scope ON commerce.published_offering_descriptions
  USING (organization_id = nullif(current_setting('app.organization_id', true), '')::uuid);

GRANT SELECT, INSERT ON commerce.offering_description_approvals, commerce.published_offering_descriptions TO wyatt_app;
