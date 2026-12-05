CREATE TABLE finance.us_wage_statement_corrections (
  organization_id uuid NOT NULL REFERENCES organization.workspaces (organization_id) ON DELETE CASCADE,
  id uuid NOT NULL,
  filed_statement_reference text NOT NULL,
  previously_reported_minor bigint NOT NULL CHECK (previously_reported_minor >= 0),
  corrected_minor bigint NOT NULL CHECK (corrected_minor >= 0 AND corrected_minor <> previously_reported_minor),
  confirmed_by text NOT NULL,
  confirmed_at timestamptz NOT NULL,
  approved_by text,
  approved_at timestamptz,
  filing_reference text,
  filed_by text,
  filed_at timestamptz,
  PRIMARY KEY (organization_id, id),
  CHECK ((approved_by IS NULL) = (approved_at IS NULL) AND approved_by <> confirmed_by AND approved_at >= confirmed_at),
  CHECK ((filing_reference IS NULL) = (filed_by IS NULL) AND (filed_by IS NULL) = (filed_at IS NULL)),
  CHECK (filed_at IS NULL OR (approved_at IS NOT NULL AND filed_at >= approved_at AND filed_by = confirmed_by))
);
ALTER TABLE finance.us_wage_statement_corrections ENABLE ROW LEVEL SECURITY;
ALTER TABLE finance.us_wage_statement_corrections FORCE ROW LEVEL SECURITY;
CREATE POLICY us_wage_statement_corrections_scope ON finance.us_wage_statement_corrections
  USING (organization_id = nullif(current_setting('app.organization_id', true), '')::uuid);
GRANT SELECT, INSERT ON finance.us_wage_statement_corrections TO wyatt_app;
GRANT UPDATE (approved_by, approved_at, filing_reference, filed_by, filed_at) ON finance.us_wage_statement_corrections TO wyatt_app;
