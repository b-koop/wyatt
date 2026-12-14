CREATE TABLE workforce.contractor_amendment_publications (
  organization_id uuid NOT NULL,
  amendment_id uuid NOT NULL,
  published_at timestamptz NOT NULL,
  published_by text NOT NULL,
  PRIMARY KEY (organization_id, amendment_id),
  FOREIGN KEY (organization_id, amendment_id)
    REFERENCES workforce.contractor_agreement_amendments (organization_id, id)
);

ALTER TABLE workforce.contractor_amendment_publications OWNER TO wyatt_owner;
ALTER TABLE workforce.contractor_amendment_publications ENABLE ROW LEVEL SECURITY;
ALTER TABLE workforce.contractor_amendment_publications FORCE ROW LEVEL SECURITY;
CREATE POLICY organization_isolation ON workforce.contractor_amendment_publications
  USING (organization_id = nullif(current_setting('app.organization_id', true), '')::uuid)
  WITH CHECK (organization_id = nullif(current_setting('app.organization_id', true), '')::uuid);

GRANT SELECT, INSERT ON workforce.contractor_amendment_publications TO wyatt_app;
