CREATE TABLE finance.employee_pay_statements (
  organization_id uuid NOT NULL,
  payroll_id uuid NOT NULL,
  employee_principal_id text NOT NULL,
  period_start date NOT NULL,
  period_end date NOT NULL CHECK (period_end >= period_start),
  currency text NOT NULL CHECK (currency ~ '^[A-Z]{3}$'),
  earnings jsonb NOT NULL CHECK (jsonb_typeof(earnings) = 'array'),
  deductions jsonb NOT NULL CHECK (jsonb_typeof(deductions) = 'array'),
  net_pay_minor bigint NOT NULL CHECK (net_pay_minor >= 0),
  employer_details text,
  published_by text NOT NULL,
  published_at timestamptz NOT NULL,
  PRIMARY KEY (organization_id, payroll_id, employee_principal_id),
  FOREIGN KEY (organization_id, payroll_id)
    REFERENCES finance.payroll_result_reviews (organization_id, payroll_id) ON DELETE CASCADE
);
ALTER TABLE finance.employee_pay_statements ENABLE ROW LEVEL SECURITY;
ALTER TABLE finance.employee_pay_statements FORCE ROW LEVEL SECURITY;
CREATE POLICY employee_pay_statements_scope ON finance.employee_pay_statements
  USING (organization_id = nullif(current_setting('app.organization_id', true), '')::uuid);
GRANT SELECT, INSERT ON finance.employee_pay_statements TO wyatt_app;
