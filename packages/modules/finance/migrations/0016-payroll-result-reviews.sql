CREATE TABLE finance.payroll_result_reviews (
  organization_id uuid NOT NULL REFERENCES organization.workspaces (organization_id) ON DELETE CASCADE,
  payroll_id uuid NOT NULL,
  result_reference text NOT NULL,
  reviewed_by text NOT NULL,
  reviewed_at timestamptz NOT NULL,
  decision text CHECK (decision IN ('approved', 'declined')),
  decided_by text,
  decided_at timestamptz,
  PRIMARY KEY (organization_id, payroll_id),
  CHECK ((decision IS NULL) = (decided_by IS NULL) AND (decision IS NULL) = (decided_at IS NULL)),
  CHECK (decided_by <> reviewed_by AND decided_at >= reviewed_at)
);
ALTER TABLE finance.payroll_result_reviews ENABLE ROW LEVEL SECURITY;
ALTER TABLE finance.payroll_result_reviews FORCE ROW LEVEL SECURITY;
CREATE POLICY payroll_result_reviews_scope ON finance.payroll_result_reviews
  USING (organization_id = nullif(current_setting('app.organization_id', true), '')::uuid);
GRANT SELECT, INSERT ON finance.payroll_result_reviews TO wyatt_app;
GRANT UPDATE (decision, decided_by, decided_at) ON finance.payroll_result_reviews TO wyatt_app;
