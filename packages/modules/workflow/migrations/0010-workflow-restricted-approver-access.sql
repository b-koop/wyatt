CREATE TABLE workflow.business_request_restricted_approvers (
  organization_id uuid NOT NULL,
  request_id uuid NOT NULL,
  approver_principal_id uuid NOT NULL,
  granted_by text NOT NULL,
  granted_at timestamptz NOT NULL,
  revoked_by text,
  revoked_at timestamptz,
  PRIMARY KEY (organization_id, request_id, approver_principal_id),
  FOREIGN KEY (organization_id, request_id)
    REFERENCES workflow.business_requests(organization_id, id) ON DELETE CASCADE,
  CHECK ((revoked_by IS NULL) = (revoked_at IS NULL))
);

ALTER TABLE workflow.business_request_restricted_approvers ENABLE ROW LEVEL SECURITY;
ALTER TABLE workflow.business_request_restricted_approvers FORCE ROW LEVEL SECURITY;
CREATE POLICY workflow_business_request_restricted_approver_scope ON workflow.business_request_restricted_approvers
  USING (organization_id = NULLIF(current_setting('app.organization_id', true), '')::uuid)
  WITH CHECK (organization_id = NULLIF(current_setting('app.organization_id', true), '')::uuid);
GRANT SELECT, INSERT ON workflow.business_request_restricted_approvers TO wyatt_app;
GRANT UPDATE (revoked_by, revoked_at) ON workflow.business_request_restricted_approvers TO wyatt_app;
