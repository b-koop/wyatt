CREATE TABLE talent.performance_review_responses (
  organization_id uuid NOT NULL REFERENCES organization.workspaces(organization_id) ON DELETE CASCADE,
  id uuid NOT NULL,
  worker_principal_id text NOT NULL CHECK (length(btrim(worker_principal_id)) > 0 AND worker_principal_id !~ '[[:cntrl:]]'),
  review_reference text NOT NULL CHECK (length(btrim(review_reference)) > 0 AND review_reference !~ '[[:cntrl:]]'),
  disputed_statement text NOT NULL CHECK (length(btrim(disputed_statement)) > 0 AND disputed_statement !~ '[[:cntrl:]]'),
  response text NOT NULL CHECK (length(btrim(response)) > 0 AND response !~ '[[:cntrl:]]'),
  recorded_at timestamptz NOT NULL,
  PRIMARY KEY (organization_id, id)
);

ALTER TABLE talent.performance_review_responses ENABLE ROW LEVEL SECURITY;
ALTER TABLE talent.performance_review_responses FORCE ROW LEVEL SECURITY;

CREATE POLICY talent_performance_review_responses_tenant_scope ON talent.performance_review_responses
  USING (organization_id = NULLIF(current_setting('app.organization_id', true), '')::uuid)
  WITH CHECK (organization_id = NULLIF(current_setting('app.organization_id', true), '')::uuid);

GRANT SELECT, INSERT ON talent.performance_review_responses TO wyatt_app;
