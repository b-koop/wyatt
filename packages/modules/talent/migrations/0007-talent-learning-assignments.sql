CREATE TABLE talent.learning_assignments (
  organization_id uuid NOT NULL REFERENCES organization.workspaces(organization_id) ON DELETE CASCADE,
  id uuid NOT NULL,
  worker_principal_id text NOT NULL CHECK (length(btrim(worker_principal_id)) > 0 AND worker_principal_id !~ '[[:cntrl:]]'),
  learning_reference text NOT NULL CHECK (length(btrim(learning_reference)) > 0 AND learning_reference !~ '[[:cntrl:]]'),
  purpose text NOT NULL CHECK (length(btrim(purpose)) > 0 AND purpose !~ '[[:cntrl:]]'),
  due_date date NOT NULL,
  assigned_by_principal_id text NOT NULL CHECK (length(btrim(assigned_by_principal_id)) > 0 AND assigned_by_principal_id !~ '[[:cntrl:]]'),
  assigned_at timestamptz NOT NULL,
  PRIMARY KEY (organization_id, id)
);

ALTER TABLE talent.learning_assignments ENABLE ROW LEVEL SECURITY;
ALTER TABLE talent.learning_assignments FORCE ROW LEVEL SECURITY;

CREATE POLICY talent_learning_assignments_tenant_scope ON talent.learning_assignments
  USING (organization_id = NULLIF(current_setting('app.organization_id', true), '')::uuid)
  WITH CHECK (organization_id = NULLIF(current_setting('app.organization_id', true), '')::uuid);

GRANT SELECT, INSERT ON talent.learning_assignments TO wyatt_app;
