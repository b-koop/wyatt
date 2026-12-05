CREATE TABLE workforce.employee_agreement_signature_requests (
  organization_id uuid NOT NULL,
  agreement_id uuid NOT NULL,
  signer_principal_id text NOT NULL,
  requested_at timestamptz NOT NULL,
  requested_by text NOT NULL,
  PRIMARY KEY (organization_id, agreement_id),
  FOREIGN KEY (organization_id, agreement_id)
    REFERENCES workforce.employee_agreement_publications (organization_id, agreement_id)
);

ALTER TABLE workforce.employee_agreement_signature_requests OWNER TO wyatt_owner;
ALTER TABLE workforce.employee_agreement_signature_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE workforce.employee_agreement_signature_requests FORCE ROW LEVEL SECURITY;
CREATE POLICY organization_isolation ON workforce.employee_agreement_signature_requests
  USING (organization_id = nullif(current_setting('app.organization_id', true), '')::uuid)
  WITH CHECK (organization_id = nullif(current_setting('app.organization_id', true), '')::uuid);

GRANT SELECT, INSERT ON workforce.employee_agreement_signature_requests TO wyatt_app;
