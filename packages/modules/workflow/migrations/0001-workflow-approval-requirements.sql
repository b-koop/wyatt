CREATE SCHEMA IF NOT EXISTS workflow;

CREATE TABLE workflow.approval_requirements (
  organization_id uuid NOT NULL,
  id uuid NOT NULL,
  action text NOT NULL CHECK (action ~ '^[a-z][a-z0-9]*([.][a-z][a-z0-9_-]*)+$'),
  name text NOT NULL CHECK (length(btrim(name)) > 0 AND name !~ '[[:cntrl:]]'),
  approver_principal_id uuid NOT NULL,
  configured_by_principal_id uuid NOT NULL,
  configured_at timestamptz NOT NULL,
  PRIMARY KEY (organization_id, id),
  UNIQUE (organization_id, action, name),
  FOREIGN KEY (organization_id) REFERENCES organization.workspaces (organization_id) ON DELETE CASCADE
);

ALTER TABLE workflow.approval_requirements ENABLE ROW LEVEL SECURITY;
ALTER TABLE workflow.approval_requirements FORCE ROW LEVEL SECURITY;

CREATE POLICY workflow_approval_requirements_tenant_scope ON workflow.approval_requirements
  USING (organization_id = NULLIF(current_setting('app.organization_id', true), '')::uuid)
  WITH CHECK (organization_id = NULLIF(current_setting('app.organization_id', true), '')::uuid);

GRANT SELECT, INSERT ON workflow.approval_requirements TO wyatt_app;
