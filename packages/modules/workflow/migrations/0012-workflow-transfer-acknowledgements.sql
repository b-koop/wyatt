ALTER TABLE workflow.record_transfer_authorizations
  ADD COLUMN review_by timestamptz CHECK (review_by > authorized_at);

CREATE TABLE workflow.record_transfer_acknowledgements (
  organization_id uuid NOT NULL,
  transfer_id uuid NOT NULL,
  acknowledged_at timestamptz NOT NULL,
  PRIMARY KEY (organization_id, transfer_id),
  FOREIGN KEY (organization_id, transfer_id)
    REFERENCES workflow.record_transfers(organization_id, id) ON DELETE CASCADE
);

ALTER TABLE workflow.record_transfer_acknowledgements ENABLE ROW LEVEL SECURITY;
ALTER TABLE workflow.record_transfer_acknowledgements FORCE ROW LEVEL SECURITY;
CREATE POLICY workflow_record_transfer_acknowledgement_scope ON workflow.record_transfer_acknowledgements
  USING (organization_id = NULLIF(current_setting('app.organization_id', true), '')::uuid)
  WITH CHECK (organization_id = NULLIF(current_setting('app.organization_id', true), '')::uuid);
GRANT SELECT, INSERT ON workflow.record_transfer_acknowledgements TO wyatt_app;
