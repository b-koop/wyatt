CREATE TABLE finance.contractor_commercial_terms (
  organization_id uuid NOT NULL REFERENCES organization.workspaces (organization_id) ON DELETE CASCADE,
  contractor_principal_id text NOT NULL,
  agreement_reference text NOT NULL,
  rate_minor bigint CHECK (rate_minor >= 0),
  payment_basis text,
  recorded_at timestamptz NOT NULL,
  recorded_by text NOT NULL,
  PRIMARY KEY (organization_id, contractor_principal_id, agreement_reference, recorded_at)
);

ALTER TABLE finance.contractor_commercial_terms ENABLE ROW LEVEL SECURITY;
ALTER TABLE finance.contractor_commercial_terms FORCE ROW LEVEL SECURITY;
CREATE POLICY contractor_commercial_terms_scope ON finance.contractor_commercial_terms
  USING (organization_id = nullif(current_setting('app.organization_id', true), '')::uuid);

GRANT SELECT, INSERT ON finance.contractor_commercial_terms TO wyatt_app;
