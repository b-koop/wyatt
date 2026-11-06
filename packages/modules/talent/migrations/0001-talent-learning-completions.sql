CREATE SCHEMA IF NOT EXISTS talent;

CREATE TABLE talent.learning_completions (
  organization_id uuid NOT NULL REFERENCES organization.workspaces(organization_id) ON DELETE CASCADE,
  id uuid NOT NULL,
  learner_principal_id text NOT NULL CHECK (length(btrim(learner_principal_id)) > 0 AND learner_principal_id !~ '[[:cntrl:]]'),
  learning_reference text NOT NULL CHECK (length(btrim(learning_reference)) > 0 AND learning_reference !~ '[[:cntrl:]]'),
  status text NOT NULL CHECK (status = 'completed'),
  completion_date date NOT NULL,
  recorded_at timestamptz NOT NULL,
  PRIMARY KEY (organization_id, id)
);

ALTER TABLE talent.learning_completions ENABLE ROW LEVEL SECURITY;
ALTER TABLE talent.learning_completions FORCE ROW LEVEL SECURITY;

CREATE POLICY talent_learning_completions_tenant_scope ON talent.learning_completions
  USING (organization_id = NULLIF(current_setting('app.organization_id', true), '')::uuid)
  WITH CHECK (organization_id = NULLIF(current_setting('app.organization_id', true), '')::uuid);

GRANT USAGE ON SCHEMA talent TO wyatt_app;
GRANT SELECT, INSERT ON talent.learning_completions TO wyatt_app;
