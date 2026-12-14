CREATE TABLE workforce.contractor_renewal_publications (
  organization_id uuid NOT NULL,
  review_id uuid NOT NULL,
  published_at timestamptz NOT NULL,
  published_by text NOT NULL,
  PRIMARY KEY (organization_id, review_id),
  FOREIGN KEY (organization_id, review_id)
    REFERENCES workforce.agreement_renewal_reviews (organization_id, id)
);

ALTER TABLE workforce.contractor_renewal_publications OWNER TO wyatt_owner;
ALTER TABLE workforce.contractor_renewal_publications ENABLE ROW LEVEL SECURITY;
ALTER TABLE workforce.contractor_renewal_publications FORCE ROW LEVEL SECURITY;
CREATE POLICY organization_isolation ON workforce.contractor_renewal_publications
  USING (organization_id = nullif(current_setting('app.organization_id', true), '')::uuid)
  WITH CHECK (organization_id = nullif(current_setting('app.organization_id', true), '')::uuid);

GRANT SELECT, INSERT ON workforce.contractor_renewal_publications TO wyatt_app;
