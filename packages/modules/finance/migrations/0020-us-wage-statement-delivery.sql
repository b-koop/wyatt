CREATE TABLE finance.us_wage_statement_delivery (
  organization_id uuid NOT NULL REFERENCES organization.workspaces (organization_id) ON DELETE CASCADE,
  employee_principal_id text NOT NULL,
  disclosure_reference text NOT NULL,
  access_through date NOT NULL CHECK (access_through >= DATE '2026-10-15'),
  prepared_at timestamptz NOT NULL,
  consented_at timestamptz,
  withdrawn_at timestamptz,
  document_reference uuid,
  notice_reference text,
  furnished_at timestamptz,
  PRIMARY KEY (organization_id, employee_principal_id),
  CHECK (consented_at >= prepared_at),
  CHECK (withdrawn_at IS NULL OR (consented_at IS NOT NULL AND withdrawn_at >= consented_at)),
  CHECK ((document_reference IS NULL) = (furnished_at IS NULL) AND (notice_reference IS NULL) = (furnished_at IS NULL)),
  CHECK (furnished_at IS NULL OR (consented_at IS NOT NULL AND furnished_at >= consented_at))
);
ALTER TABLE finance.us_wage_statement_delivery ENABLE ROW LEVEL SECURITY;
ALTER TABLE finance.us_wage_statement_delivery FORCE ROW LEVEL SECURITY;
CREATE POLICY us_wage_statement_delivery_scope ON finance.us_wage_statement_delivery
  USING (organization_id = nullif(current_setting('app.organization_id', true), '')::uuid);
GRANT SELECT, INSERT ON finance.us_wage_statement_delivery TO wyatt_app;
GRANT UPDATE (consented_at, withdrawn_at, document_reference, notice_reference, furnished_at) ON finance.us_wage_statement_delivery TO wyatt_app;
