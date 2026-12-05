CREATE TABLE workflow.record_transfer_mismatches (
  organization_id uuid NOT NULL,
  transfer_id uuid NOT NULL,
  field text NOT NULL CHECK (field IN ('requestReference', 'businessArea', 'description')),
  reason text NOT NULL CHECK (reason IN ('unsupported_format', 'different_meaning')),
  reported_at timestamptz NOT NULL,
  PRIMARY KEY (organization_id, transfer_id, field),
  FOREIGN KEY (organization_id, transfer_id)
    REFERENCES workflow.record_transfers(organization_id, id) ON DELETE CASCADE
);

CREATE TABLE workflow.record_transfer_mismatch_resolutions (
  organization_id uuid NOT NULL,
  transfer_id uuid NOT NULL,
  field text NOT NULL,
  corrected_value text NOT NULL CHECK (char_length(corrected_value) BETWEEN 1 AND 2000),
  decided_at timestamptz NOT NULL,
  PRIMARY KEY (organization_id, transfer_id, field),
  FOREIGN KEY (organization_id, transfer_id, field)
    REFERENCES workflow.record_transfer_mismatches(organization_id, transfer_id, field) ON DELETE CASCADE
);

ALTER TABLE workflow.record_transfer_mismatches ENABLE ROW LEVEL SECURITY;
ALTER TABLE workflow.record_transfer_mismatches FORCE ROW LEVEL SECURITY;
CREATE POLICY workflow_record_transfer_mismatch_scope ON workflow.record_transfer_mismatches
  USING (organization_id = NULLIF(current_setting('app.organization_id', true), '')::uuid)
  WITH CHECK (organization_id = NULLIF(current_setting('app.organization_id', true), '')::uuid);

ALTER TABLE workflow.record_transfer_mismatch_resolutions ENABLE ROW LEVEL SECURITY;
ALTER TABLE workflow.record_transfer_mismatch_resolutions FORCE ROW LEVEL SECURITY;
CREATE POLICY workflow_record_transfer_mismatch_resolution_scope ON workflow.record_transfer_mismatch_resolutions
  USING (organization_id = NULLIF(current_setting('app.organization_id', true), '')::uuid)
  WITH CHECK (organization_id = NULLIF(current_setting('app.organization_id', true), '')::uuid);

GRANT SELECT, INSERT ON workflow.record_transfer_mismatches, workflow.record_transfer_mismatch_resolutions TO wyatt_app;
