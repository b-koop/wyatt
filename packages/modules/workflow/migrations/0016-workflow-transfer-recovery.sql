CREATE TABLE workflow.record_transfer_failures (
  organization_id uuid NOT NULL,
  request_id uuid NOT NULL,
  recipient_principal_id text NOT NULL,
  reported_at timestamptz NOT NULL,
  reported_by text NOT NULL,
  PRIMARY KEY (organization_id, request_id, recipient_principal_id),
  FOREIGN KEY (organization_id, request_id, recipient_principal_id)
    REFERENCES workflow.record_transfer_authorizations(organization_id, request_id, recipient_principal_id) ON DELETE CASCADE
);

CREATE TABLE workflow.record_transfer_recovery_approvals (
  organization_id uuid NOT NULL,
  request_id uuid NOT NULL,
  recipient_principal_id text NOT NULL,
  approved_at timestamptz NOT NULL,
  PRIMARY KEY (organization_id, request_id, recipient_principal_id),
  FOREIGN KEY (organization_id, request_id, recipient_principal_id)
    REFERENCES workflow.record_transfer_failures(organization_id, request_id, recipient_principal_id) ON DELETE CASCADE
);

ALTER TABLE workflow.record_transfer_failures ENABLE ROW LEVEL SECURITY;
ALTER TABLE workflow.record_transfer_failures FORCE ROW LEVEL SECURITY;
CREATE POLICY workflow_record_transfer_failure_scope ON workflow.record_transfer_failures
  USING (organization_id = NULLIF(current_setting('app.organization_id', true), '')::uuid)
  WITH CHECK (organization_id = NULLIF(current_setting('app.organization_id', true), '')::uuid);

ALTER TABLE workflow.record_transfer_recovery_approvals ENABLE ROW LEVEL SECURITY;
ALTER TABLE workflow.record_transfer_recovery_approvals FORCE ROW LEVEL SECURITY;
CREATE POLICY workflow_record_transfer_recovery_approval_scope ON workflow.record_transfer_recovery_approvals
  USING (organization_id = NULLIF(current_setting('app.organization_id', true), '')::uuid)
  WITH CHECK (organization_id = NULLIF(current_setting('app.organization_id', true), '')::uuid);

GRANT SELECT, INSERT ON workflow.record_transfer_failures, workflow.record_transfer_recovery_approvals TO wyatt_app;
