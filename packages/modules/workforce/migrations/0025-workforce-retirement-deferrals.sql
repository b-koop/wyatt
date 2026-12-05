CREATE TABLE workforce.retirement_deferral_terms (
  organization_id uuid NOT NULL,
  election_id uuid NOT NULL,
  effective_payroll_date date NOT NULL,
  max_rate_basis_points integer NOT NULL CHECK (max_rate_basis_points BETWEEN 0 AND 10000),
  tax_treatment text NOT NULL CHECK (tax_treatment IN ('pre_tax', 'roth')),
  policy_reference text NOT NULL CHECK (char_length(btrim(policy_reference)) BETWEEN 1 AND 2000),
  recorded_by text NOT NULL,
  recorded_at timestamptz NOT NULL,
  PRIMARY KEY (organization_id, election_id, effective_payroll_date),
  FOREIGN KEY (organization_id, election_id)
    REFERENCES workforce.employee_enrollment_elections (organization_id, id) ON DELETE CASCADE
);

CREATE TABLE workforce.retirement_deferral_changes (
  organization_id uuid NOT NULL,
  election_id uuid NOT NULL,
  effective_payroll_date date NOT NULL,
  rate_basis_points integer NOT NULL CHECK (rate_basis_points BETWEEN 0 AND 10000),
  submitted_at timestamptz NOT NULL,
  PRIMARY KEY (organization_id, election_id, effective_payroll_date),
  FOREIGN KEY (organization_id, election_id, effective_payroll_date)
    REFERENCES workforce.retirement_deferral_terms (organization_id, election_id, effective_payroll_date) ON DELETE CASCADE
);

ALTER TABLE workforce.retirement_deferral_terms OWNER TO wyatt_owner;
ALTER TABLE workforce.retirement_deferral_terms ENABLE ROW LEVEL SECURITY;
ALTER TABLE workforce.retirement_deferral_terms FORCE ROW LEVEL SECURITY;
CREATE POLICY organization_isolation ON workforce.retirement_deferral_terms
  USING (organization_id = nullif(current_setting('app.organization_id', true), '')::uuid)
  WITH CHECK (organization_id = nullif(current_setting('app.organization_id', true), '')::uuid);

ALTER TABLE workforce.retirement_deferral_changes OWNER TO wyatt_owner;
ALTER TABLE workforce.retirement_deferral_changes ENABLE ROW LEVEL SECURITY;
ALTER TABLE workforce.retirement_deferral_changes FORCE ROW LEVEL SECURITY;
CREATE POLICY organization_isolation ON workforce.retirement_deferral_changes
  USING (organization_id = nullif(current_setting('app.organization_id', true), '')::uuid)
  WITH CHECK (organization_id = nullif(current_setting('app.organization_id', true), '')::uuid);

GRANT SELECT, INSERT ON workforce.retirement_deferral_terms, workforce.retirement_deferral_changes TO wyatt_app;
