CREATE TABLE workflow.approval_requests (
  organization_id uuid NOT NULL,
  id uuid NOT NULL,
  action text NOT NULL CHECK (action ~ '^[a-z][a-z0-9]*([.][a-z][a-z0-9_-]*)+$'),
  subject_id uuid NOT NULL,
  requirement_id uuid NOT NULL,
  approver_principal_id uuid NOT NULL,
  requested_by_principal_id uuid NOT NULL,
  requested_at timestamptz NOT NULL,
  decision text CHECK (decision IN ('approved', 'rejected')),
  decided_at timestamptz,
  PRIMARY KEY (organization_id, id),
  FOREIGN KEY (organization_id, requirement_id)
    REFERENCES workflow.approval_requirements (organization_id, id) ON DELETE CASCADE,
  FOREIGN KEY (organization_id) REFERENCES organization.workspaces (organization_id) ON DELETE CASCADE,
  CHECK ((decision IS NULL) = (decided_at IS NULL))
);

ALTER TABLE workflow.approval_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE workflow.approval_requests FORCE ROW LEVEL SECURITY;

CREATE POLICY workflow_approval_requests_tenant_scope ON workflow.approval_requests
  USING (organization_id = NULLIF(current_setting('app.organization_id', true), '')::uuid)
  WITH CHECK (organization_id = NULLIF(current_setting('app.organization_id', true), '')::uuid);

GRANT SELECT, INSERT, UPDATE ON workflow.approval_requests TO wyatt_app;
