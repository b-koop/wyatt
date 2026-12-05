CREATE TABLE workforce.employee_agreement_responses (
  organization_id uuid NOT NULL,
  agreement_id uuid NOT NULL,
  signer_principal_id text NOT NULL,
  signature_name text NOT NULL CHECK (char_length(btrim(signature_name)) BETWEEN 1 AND 200),
  responded_at timestamptz NOT NULL,
  PRIMARY KEY (organization_id, agreement_id),
  FOREIGN KEY (organization_id, agreement_id)
    REFERENCES workforce.employee_agreement_signature_requests (organization_id, agreement_id)
);

ALTER TABLE workforce.employee_agreement_responses OWNER TO wyatt_owner;
ALTER TABLE workforce.employee_agreement_responses ENABLE ROW LEVEL SECURITY;
ALTER TABLE workforce.employee_agreement_responses FORCE ROW LEVEL SECURITY;
CREATE POLICY organization_isolation ON workforce.employee_agreement_responses
  USING (organization_id = nullif(current_setting('app.organization_id', true), '')::uuid)
  WITH CHECK (organization_id = nullif(current_setting('app.organization_id', true), '')::uuid);

GRANT SELECT, INSERT ON workforce.employee_agreement_responses TO wyatt_app;
