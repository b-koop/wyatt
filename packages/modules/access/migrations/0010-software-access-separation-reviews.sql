CREATE TABLE access.software_access_separation_reviews (
  organization_id uuid NOT NULL,
  worker_principal_id text NOT NULL,
  released_entitlements text[] NOT NULL,
  reviewed_at timestamptz NOT NULL,
  reviewed_by text NOT NULL,
  PRIMARY KEY (organization_id, worker_principal_id),
  FOREIGN KEY (organization_id, worker_principal_id)
    REFERENCES access.worker_access_separations (organization_id, worker_principal_id) ON DELETE CASCADE
);

ALTER TABLE access.software_access_separation_reviews ENABLE ROW LEVEL SECURITY;
ALTER TABLE access.software_access_separation_reviews FORCE ROW LEVEL SECURITY;
CREATE POLICY software_access_separation_reviews_scope ON access.software_access_separation_reviews
  USING (organization_id = nullif(current_setting('app.organization_id', true), '')::uuid)
  WITH CHECK (organization_id = nullif(current_setting('app.organization_id', true), '')::uuid);

GRANT SELECT, INSERT ON access.software_access_separation_reviews TO wyatt_app;
