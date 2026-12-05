CREATE TABLE workforce.retirement_withholdings (
  organization_id uuid NOT NULL,
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  election_id uuid NOT NULL,
  effective_payroll_date date NOT NULL,
  period_start date NOT NULL,
  period_end date NOT NULL CHECK (period_end >= period_start),
  payroll_reference text NOT NULL,
  amount_minor integer NOT NULL CHECK (amount_minor > 0),
  withheld_at timestamptz NOT NULL,
  segregation_ready_at timestamptz NOT NULL CHECK (segregation_ready_at >= withheld_at),
  recorded_by text NOT NULL,
  PRIMARY KEY (organization_id, id),
  UNIQUE (organization_id, election_id, effective_payroll_date),
  UNIQUE (organization_id, payroll_reference),
  FOREIGN KEY (organization_id, election_id, effective_payroll_date)
    REFERENCES workforce.retirement_deferral_changes (organization_id, election_id, effective_payroll_date) ON DELETE CASCADE,
  CHECK (effective_payroll_date BETWEEN period_start AND period_end)
);

CREATE TABLE workforce.retirement_deposit_receipts (
  organization_id uuid NOT NULL,
  withholding_id uuid NOT NULL,
  deposit_reference text NOT NULL,
  deposited_at timestamptz NOT NULL,
  recorded_by text NOT NULL,
  PRIMARY KEY (organization_id, withholding_id),
  UNIQUE (organization_id, deposit_reference),
  FOREIGN KEY (organization_id, withholding_id)
    REFERENCES workforce.retirement_withholdings (organization_id, id) ON DELETE CASCADE
);

ALTER TABLE workforce.retirement_withholdings OWNER TO wyatt_owner;
ALTER TABLE workforce.retirement_withholdings ENABLE ROW LEVEL SECURITY;
ALTER TABLE workforce.retirement_withholdings FORCE ROW LEVEL SECURITY;
CREATE POLICY organization_isolation ON workforce.retirement_withholdings
  USING (organization_id = nullif(current_setting('app.organization_id', true), '')::uuid)
  WITH CHECK (organization_id = nullif(current_setting('app.organization_id', true), '')::uuid);

ALTER TABLE workforce.retirement_deposit_receipts OWNER TO wyatt_owner;
ALTER TABLE workforce.retirement_deposit_receipts ENABLE ROW LEVEL SECURITY;
ALTER TABLE workforce.retirement_deposit_receipts FORCE ROW LEVEL SECURITY;
CREATE POLICY organization_isolation ON workforce.retirement_deposit_receipts
  USING (organization_id = nullif(current_setting('app.organization_id', true), '')::uuid)
  WITH CHECK (organization_id = nullif(current_setting('app.organization_id', true), '')::uuid);

GRANT SELECT, INSERT ON workforce.retirement_withholdings, workforce.retirement_deposit_receipts TO wyatt_app;
