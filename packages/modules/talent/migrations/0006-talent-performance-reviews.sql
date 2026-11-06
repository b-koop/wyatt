CREATE TABLE talent.performance_reviews (
  organization_id uuid NOT NULL REFERENCES organization.workspaces(organization_id) ON DELETE CASCADE,
  id uuid NOT NULL,
  manager_principal_id text NOT NULL CHECK (length(btrim(manager_principal_id)) > 0 AND manager_principal_id !~ '[[:cntrl:]]'),
  worker_principal_id text NOT NULL CHECK (length(btrim(worker_principal_id)) > 0 AND worker_principal_id !~ '[[:cntrl:]]'),
  objective_id uuid NOT NULL,
  review_reference text NOT NULL CHECK (length(btrim(review_reference)) > 0 AND review_reference !~ '[[:cntrl:]]'),
  feedback_date date NOT NULL,
  evidence text NOT NULL CHECK (length(btrim(evidence)) > 0 AND evidence !~ '[[:cntrl:]]'),
  outcome text NOT NULL CHECK (length(btrim(outcome)) > 0 AND outcome !~ '[[:cntrl:]]'),
  worker_comments jsonb NOT NULL CHECK (jsonb_typeof(worker_comments) = 'array' AND jsonb_array_length(worker_comments) > 0),
  agreed_next_steps text NOT NULL CHECK (length(btrim(agreed_next_steps)) > 0 AND agreed_next_steps !~ '[[:cntrl:]]'),
  recorded_at timestamptz NOT NULL,
  PRIMARY KEY (organization_id, id),
  FOREIGN KEY (organization_id, objective_id)
    REFERENCES talent.performance_objectives(organization_id, id)
);

ALTER TABLE talent.performance_reviews ENABLE ROW LEVEL SECURITY;
ALTER TABLE talent.performance_reviews FORCE ROW LEVEL SECURITY;

CREATE POLICY talent_performance_reviews_tenant_scope ON talent.performance_reviews
  USING (organization_id = NULLIF(current_setting('app.organization_id', true), '')::uuid)
  WITH CHECK (organization_id = NULLIF(current_setting('app.organization_id', true), '')::uuid);

GRANT SELECT, INSERT ON talent.performance_reviews TO wyatt_app;
