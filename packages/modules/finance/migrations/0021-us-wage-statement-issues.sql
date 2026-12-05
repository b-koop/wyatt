CREATE TABLE finance.us_wage_statement_issues (
  organization_id uuid NOT NULL,
  id uuid NOT NULL,
  employee_principal_id text NOT NULL,
  reported_at timestamptz NOT NULL,
  issue text NOT NULL,
  decision text CHECK (decision IN ('correction_required', 'no_correction')),
  reviewed_at timestamptz,
  reviewed_by text,
  correction_id uuid,
  PRIMARY KEY (organization_id, id),
  FOREIGN KEY (organization_id, employee_principal_id)
    REFERENCES finance.us_wage_statement_delivery (organization_id, employee_principal_id) ON DELETE CASCADE,
  FOREIGN KEY (organization_id, correction_id)
    REFERENCES finance.us_wage_statement_corrections (organization_id, id),
  CHECK ((decision IS NULL) = (reviewed_at IS NULL) AND (decision IS NULL) = (reviewed_by IS NULL)),
  CHECK (coalesce(decision = 'correction_required', false) = (correction_id IS NOT NULL)),
  CHECK (reviewed_at >= reported_at)
);
ALTER TABLE finance.us_wage_statement_issues ENABLE ROW LEVEL SECURITY;
ALTER TABLE finance.us_wage_statement_issues FORCE ROW LEVEL SECURITY;
CREATE POLICY us_wage_statement_issues_scope ON finance.us_wage_statement_issues
  USING (organization_id = nullif(current_setting('app.organization_id', true), '')::uuid);
GRANT SELECT, INSERT ON finance.us_wage_statement_issues TO wyatt_app;
GRANT UPDATE (decision, reviewed_at, reviewed_by, correction_id) ON finance.us_wage_statement_issues TO wyatt_app;
