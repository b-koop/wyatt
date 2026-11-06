CREATE TABLE talent.learning_access_barrier_reports (
  organization_id uuid NOT NULL REFERENCES organization.workspaces(organization_id) ON DELETE CASCADE,
  id uuid NOT NULL,
  worker_principal_id text NOT NULL CHECK (length(btrim(worker_principal_id)) > 0 AND worker_principal_id !~ '[[:cntrl:]]'),
  assignment_reference text NOT NULL CHECK (length(btrim(assignment_reference)) > 0 AND assignment_reference !~ '[[:cntrl:]]'),
  access_barrier text NOT NULL CHECK (length(btrim(access_barrier)) > 0 AND access_barrier !~ '[[:cntrl:]]'),
  status text NOT NULL CHECK (status = 'unresolved'),
  recorded_at timestamptz NOT NULL,
  PRIMARY KEY (organization_id, id)
);

ALTER TABLE talent.learning_access_barrier_reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE talent.learning_access_barrier_reports FORCE ROW LEVEL SECURITY;

CREATE POLICY talent_learning_access_barrier_reports_tenant_scope ON talent.learning_access_barrier_reports
  USING (organization_id = NULLIF(current_setting('app.organization_id', true), '')::uuid)
  WITH CHECK (organization_id = NULLIF(current_setting('app.organization_id', true), '')::uuid);

GRANT SELECT, INSERT ON talent.learning_access_barrier_reports TO wyatt_app;
