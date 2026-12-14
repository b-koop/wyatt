CREATE TABLE access.contractor_engagement_access_reviews (
  organization_id uuid NOT NULL,
  contractor_principal_id text NOT NULL,
  change_reference text NOT NULL,
  revised_work_purpose text NOT NULL,
  retained text[] NOT NULL,
  flagged text[] NOT NULL,
  submitted_at timestamptz NOT NULL,
  submitted_by text NOT NULL,
  PRIMARY KEY (organization_id, contractor_principal_id, change_reference)
);

ALTER TABLE access.contractor_engagement_access_reviews ENABLE ROW LEVEL SECURITY;
ALTER TABLE access.contractor_engagement_access_reviews FORCE ROW LEVEL SECURITY;
CREATE POLICY contractor_engagement_access_reviews_scope ON access.contractor_engagement_access_reviews
  USING (organization_id = nullif(current_setting('app.organization_id', true), '')::uuid);

GRANT SELECT, INSERT ON access.contractor_engagement_access_reviews TO wyatt_app;
