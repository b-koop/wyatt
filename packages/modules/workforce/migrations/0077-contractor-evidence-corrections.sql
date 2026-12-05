CREATE TABLE workforce.contractor_evidence_corrections (
  organization_id uuid NOT NULL,
  request_id uuid NOT NULL,
  document_reference text NOT NULL,
  submitted_at timestamptz NOT NULL,
  PRIMARY KEY (organization_id, request_id),
  FOREIGN KEY (organization_id, request_id) REFERENCES workforce.contractor_detail_requests (organization_id, id) ON DELETE CASCADE
);
ALTER TABLE workforce.contractor_evidence_corrections ENABLE ROW LEVEL SECURITY;
ALTER TABLE workforce.contractor_evidence_corrections FORCE ROW LEVEL SECURITY;
CREATE POLICY contractor_evidence_corrections_scope ON workforce.contractor_evidence_corrections
  USING (organization_id = nullif(current_setting('app.organization_id', true), '')::uuid);
GRANT SELECT, INSERT ON workforce.contractor_evidence_corrections TO wyatt_app;
