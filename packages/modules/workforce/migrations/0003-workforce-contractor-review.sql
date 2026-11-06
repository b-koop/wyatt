CREATE TABLE workforce.contractor_profiles (
  organization_id uuid NOT NULL,
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  person_id text NOT NULL,
  work_details text NOT NULL,
  occupation text NOT NULL,
  PRIMARY KEY (organization_id, id)
);

ALTER TABLE workforce.contractor_profiles OWNER TO wyatt_owner;
ALTER TABLE workforce.contractor_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE workforce.contractor_profiles FORCE ROW LEVEL SECURITY;

CREATE POLICY organization_isolation ON workforce.contractor_profiles
  USING (organization_id = nullif(current_setting('app.organization_id', true), '')::uuid)
  WITH CHECK (organization_id = nullif(current_setting('app.organization_id', true), '')::uuid);

CREATE TABLE workforce.contractor_classification_reviews (
  organization_id uuid NOT NULL,
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  profile_id uuid NOT NULL,
  status text NOT NULL DEFAULT 'pending' CHECK (status = 'pending'),
  PRIMARY KEY (organization_id, id),
  UNIQUE (organization_id, profile_id),
  FOREIGN KEY (organization_id, profile_id)
    REFERENCES workforce.contractor_profiles (organization_id, id)
);

ALTER TABLE workforce.contractor_classification_reviews OWNER TO wyatt_owner;
ALTER TABLE workforce.contractor_classification_reviews ENABLE ROW LEVEL SECURITY;
ALTER TABLE workforce.contractor_classification_reviews FORCE ROW LEVEL SECURITY;

CREATE POLICY organization_isolation ON workforce.contractor_classification_reviews
  USING (organization_id = nullif(current_setting('app.organization_id', true), '')::uuid)
  WITH CHECK (organization_id = nullif(current_setting('app.organization_id', true), '')::uuid);

GRANT SELECT, INSERT ON workforce.contractor_profiles TO wyatt_app;
GRANT SELECT, INSERT ON workforce.contractor_classification_reviews TO wyatt_app;
