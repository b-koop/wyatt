CREATE TABLE workforce.employee_retention_reviews (
  organization_id uuid NOT NULL,
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  profile_id uuid NOT NULL,
  review_date date NOT NULL,
  retention_basis text NOT NULL CHECK (length(trim(retention_basis)) > 0),
  review_outcome text NOT NULL CHECK (length(trim(review_outcome)) > 0),
  recorded_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (organization_id, id),
  FOREIGN KEY (organization_id, profile_id)
    REFERENCES workforce.employee_profiles (organization_id, id)
);

ALTER TABLE workforce.employee_retention_reviews OWNER TO wyatt_owner;
ALTER TABLE workforce.employee_retention_reviews ENABLE ROW LEVEL SECURITY;
ALTER TABLE workforce.employee_retention_reviews FORCE ROW LEVEL SECURITY;

CREATE POLICY organization_isolation ON workforce.employee_retention_reviews
  USING (organization_id = nullif(current_setting('app.organization_id', true), '')::uuid)
  WITH CHECK (organization_id = nullif(current_setting('app.organization_id', true), '')::uuid);

GRANT SELECT, INSERT ON workforce.employee_retention_reviews TO wyatt_app;
