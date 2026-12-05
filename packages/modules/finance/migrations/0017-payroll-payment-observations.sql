CREATE TABLE finance.payroll_payment_observations (
  organization_id uuid NOT NULL,
  payroll_id uuid NOT NULL,
  outcome text NOT NULL CHECK (outcome IN ('completed', 'unresolved')),
  source_reference text NOT NULL,
  observed_at timestamptz NOT NULL,
  observed_by text NOT NULL,
  PRIMARY KEY (organization_id, payroll_id, outcome),
  FOREIGN KEY (organization_id, payroll_id)
    REFERENCES finance.payroll_result_reviews (organization_id, payroll_id) ON DELETE CASCADE
);
ALTER TABLE finance.payroll_payment_observations ENABLE ROW LEVEL SECURITY;
ALTER TABLE finance.payroll_payment_observations FORCE ROW LEVEL SECURITY;
CREATE POLICY payroll_payment_observations_scope ON finance.payroll_payment_observations
  USING (organization_id = nullif(current_setting('app.organization_id', true), '')::uuid);
GRANT SELECT, INSERT ON finance.payroll_payment_observations TO wyatt_app;
