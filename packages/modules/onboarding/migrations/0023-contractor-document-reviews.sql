CREATE TABLE onboarding.contractor_document_reviews (
  organization_id uuid NOT NULL,
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  contractor_onboarding_id uuid NOT NULL,
  engagement_id uuid NOT NULL,
  document_ids uuid[] NOT NULL CHECK (cardinality(document_ids) BETWEEN 1 AND 50),
  instructions text NOT NULL CHECK (char_length(btrim(instructions)) BETWEEN 1 AND 2000),
  assigned_by text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (organization_id, id),
  FOREIGN KEY (organization_id, contractor_onboarding_id)
    REFERENCES onboarding.contractor_onboardings (organization_id, id)
);

ALTER TABLE onboarding.contractor_document_reviews OWNER TO wyatt_owner;
ALTER TABLE onboarding.contractor_document_reviews ENABLE ROW LEVEL SECURITY;
ALTER TABLE onboarding.contractor_document_reviews FORCE ROW LEVEL SECURITY;
CREATE POLICY organization_isolation ON onboarding.contractor_document_reviews
  USING (organization_id = nullif(current_setting('app.organization_id', true), '')::uuid)
  WITH CHECK (organization_id = nullif(current_setting('app.organization_id', true), '')::uuid);

GRANT SELECT, INSERT ON onboarding.contractor_document_reviews TO wyatt_app;
