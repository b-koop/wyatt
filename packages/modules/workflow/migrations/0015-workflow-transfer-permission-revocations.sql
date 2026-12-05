CREATE TABLE workflow.record_transfer_permission_revocations (
  organization_id uuid NOT NULL,
  request_id uuid NOT NULL,
  recipient_principal_id text NOT NULL,
  revoked_at timestamptz NOT NULL,
  access_reviewer_principal_id text NOT NULL,
  PRIMARY KEY (organization_id, request_id, recipient_principal_id),
  FOREIGN KEY (organization_id, request_id, recipient_principal_id)
    REFERENCES workflow.record_transfer_authorizations(organization_id, request_id, recipient_principal_id) ON DELETE CASCADE
);

ALTER TABLE workflow.record_transfer_permission_revocations ENABLE ROW LEVEL SECURITY;
ALTER TABLE workflow.record_transfer_permission_revocations FORCE ROW LEVEL SECURITY;
CREATE POLICY workflow_record_transfer_revocation_scope ON workflow.record_transfer_permission_revocations
  USING (organization_id = NULLIF(current_setting('app.organization_id', true), '')::uuid)
  WITH CHECK (organization_id = NULLIF(current_setting('app.organization_id', true), '')::uuid);
GRANT SELECT, INSERT ON workflow.record_transfer_permission_revocations TO wyatt_app;
