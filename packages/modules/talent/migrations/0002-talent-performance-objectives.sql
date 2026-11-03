CREATE TABLE talent.performance_objectives (
  organization_id uuid NOT NULL REFERENCES organization.workspaces(organization_id) ON DELETE CASCADE,
  id uuid NOT NULL,
  worker_principal_id text NOT NULL CHECK (length(btrim(worker_principal_id)) > 0 AND worker_principal_id !~ '[[:cntrl:]]'),
  objective text NOT NULL CHECK (length(btrim(objective)) > 0 AND objective !~ '[[:cntrl:]]'),
  success_measure text NOT NULL CHECK (length(btrim(success_measure)) > 0 AND success_measure !~ '[[:cntrl:]]'),
  review_date date NOT NULL,
  recorded_at timestamptz NOT NULL,
  PRIMARY KEY (organization_id, id)
);

ALTER TABLE talent.performance_objectives ENABLE ROW LEVEL SECURITY;
ALTER TABLE talent.performance_objectives FORCE ROW LEVEL SECURITY;

CREATE POLICY talent_performance_objectives_tenant_scope ON talent.performance_objectives
  USING (organization_id = NULLIF(current_setting('app.organization_id', true), '')::uuid)
  WITH CHECK (organization_id = NULLIF(current_setting('app.organization_id', true), '')::uuid);

GRANT SELECT, INSERT ON talent.performance_objectives TO wyatt_app;
