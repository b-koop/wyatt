CREATE TABLE workforce.employee_agreement_signature_failures (
  organization_id uuid NOT NULL,
  agreement_id uuid NOT NULL,
  attempt_id uuid NOT NULL,
  signer_principal_id text NOT NULL,
  failure_code text NOT NULL CHECK (failure_code IN ('technical_failure', 'timed_out', 'unknown')),
  reported_at timestamptz NOT NULL,
  PRIMARY KEY (organization_id, agreement_id, attempt_id),
  FOREIGN KEY (organization_id, agreement_id)
    REFERENCES workforce.employee_agreement_signature_requests (organization_id, agreement_id)
);

ALTER TABLE workforce.employee_agreement_signature_failures OWNER TO wyatt_owner;
ALTER TABLE workforce.employee_agreement_signature_failures ENABLE ROW LEVEL SECURITY;
ALTER TABLE workforce.employee_agreement_signature_failures FORCE ROW LEVEL SECURITY;
CREATE POLICY organization_isolation ON workforce.employee_agreement_signature_failures
  USING (organization_id = nullif(current_setting('app.organization_id', true), '')::uuid)
  WITH CHECK (organization_id = nullif(current_setting('app.organization_id', true), '')::uuid);

GRANT SELECT, INSERT ON workforce.employee_agreement_signature_failures TO wyatt_app;
