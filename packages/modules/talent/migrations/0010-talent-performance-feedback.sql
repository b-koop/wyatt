CREATE TABLE talent.performance_feedback (
  organization_id uuid NOT NULL,
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  objective_id uuid NOT NULL,
  author_principal_id text NOT NULL,
  feedback text NOT NULL CHECK (length(btrim(feedback)) BETWEEN 1 AND 2000),
  feedback_date date NOT NULL,
  recorded_at timestamptz NOT NULL,
  PRIMARY KEY (organization_id, id),
  FOREIGN KEY (organization_id, objective_id) REFERENCES talent.performance_objectives (organization_id, id) ON DELETE CASCADE
);
CREATE INDEX talent_performance_feedback_objective ON talent.performance_feedback (organization_id, objective_id, recorded_at);

ALTER TABLE talent.performance_feedback ENABLE ROW LEVEL SECURITY;
ALTER TABLE talent.performance_feedback FORCE ROW LEVEL SECURITY;
CREATE POLICY talent_performance_feedback_tenant_scope ON talent.performance_feedback
  USING (organization_id = nullif(current_setting('app.organization_id', true), '')::uuid);
GRANT SELECT, INSERT ON talent.performance_feedback TO wyatt_app;
