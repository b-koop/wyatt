CREATE TABLE workflow.record_transfer_authorizations (
  organization_id uuid NOT NULL,
  request_id uuid NOT NULL,
  recipient_principal_id text NOT NULL,
  authorized_at timestamptz NOT NULL,
  valid_until timestamptz NOT NULL CHECK (valid_until > authorized_at),
  PRIMARY KEY (organization_id, request_id, recipient_principal_id),
  FOREIGN KEY (organization_id, request_id)
    REFERENCES workflow.business_requests(organization_id, id) ON DELETE CASCADE
);

CREATE TABLE workflow.record_transfers (
  organization_id uuid NOT NULL,
  id uuid NOT NULL,
  request_id uuid NOT NULL,
  recipient_principal_id text NOT NULL,
  sender_principal_id text NOT NULL,
  payload jsonb NOT NULL CHECK (jsonb_typeof(payload) = 'object'),
  sent_at timestamptz NOT NULL,
  PRIMARY KEY (organization_id, id),
  UNIQUE (organization_id, request_id, recipient_principal_id),
  FOREIGN KEY (organization_id, request_id, recipient_principal_id)
    REFERENCES workflow.record_transfer_authorizations(organization_id, request_id, recipient_principal_id) ON DELETE CASCADE
);

ALTER TABLE workflow.record_transfer_authorizations ENABLE ROW LEVEL SECURITY;
ALTER TABLE workflow.record_transfer_authorizations FORCE ROW LEVEL SECURITY;
CREATE POLICY workflow_record_transfer_authorization_scope ON workflow.record_transfer_authorizations
  USING (organization_id = NULLIF(current_setting('app.organization_id', true), '')::uuid)
  WITH CHECK (organization_id = NULLIF(current_setting('app.organization_id', true), '')::uuid);

ALTER TABLE workflow.record_transfers ENABLE ROW LEVEL SECURITY;
ALTER TABLE workflow.record_transfers FORCE ROW LEVEL SECURITY;
CREATE POLICY workflow_record_transfer_scope ON workflow.record_transfers
  USING (organization_id = NULLIF(current_setting('app.organization_id', true), '')::uuid)
  WITH CHECK (organization_id = NULLIF(current_setting('app.organization_id', true), '')::uuid);
GRANT SELECT, INSERT ON workflow.record_transfer_authorizations, workflow.record_transfers TO wyatt_app;
