CREATE TABLE workforce.benefit_deduction_instructions (
  organization_id uuid NOT NULL,
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  election_id uuid NOT NULL,
  amount_minor integer NOT NULL CHECK (amount_minor > 0),
  currency text NOT NULL CHECK (currency ~ '^[A-Z]{3}$'),
  effective_on date NOT NULL,
  authorized_at timestamptz NOT NULL,
  authorized_by text NOT NULL,
  PRIMARY KEY (organization_id, id),
  UNIQUE (organization_id, election_id, effective_on),
  FOREIGN KEY (organization_id, election_id)
    REFERENCES workforce.employee_enrollment_elections (organization_id, id) ON DELETE CASCADE
);

CREATE TABLE workforce.benefit_deduction_results (
  organization_id uuid NOT NULL,
  instruction_id uuid NOT NULL,
  period_start date NOT NULL,
  period_end date NOT NULL CHECK (period_end >= period_start),
  outcome text NOT NULL CHECK (outcome IN ('applied', 'held')),
  applied_amount_minor integer,
  recorded_at timestamptz NOT NULL,
  recorded_by text NOT NULL,
  PRIMARY KEY (organization_id, instruction_id, period_start),
  FOREIGN KEY (organization_id, instruction_id)
    REFERENCES workforce.benefit_deduction_instructions (organization_id, id) ON DELETE CASCADE,
  CHECK (
    (outcome = 'applied' AND applied_amount_minor IS NOT NULL AND applied_amount_minor > 0)
    OR (outcome = 'held' AND applied_amount_minor IS NULL)
  )
);

CREATE UNIQUE INDEX benefit_deduction_applied_once
  ON workforce.benefit_deduction_results (organization_id, instruction_id) WHERE outcome = 'applied';

ALTER TABLE workforce.benefit_deduction_instructions OWNER TO wyatt_owner;
ALTER TABLE workforce.benefit_deduction_instructions ENABLE ROW LEVEL SECURITY;
ALTER TABLE workforce.benefit_deduction_instructions FORCE ROW LEVEL SECURITY;
CREATE POLICY organization_isolation ON workforce.benefit_deduction_instructions
  USING (organization_id = nullif(current_setting('app.organization_id', true), '')::uuid)
  WITH CHECK (organization_id = nullif(current_setting('app.organization_id', true), '')::uuid);

ALTER TABLE workforce.benefit_deduction_results OWNER TO wyatt_owner;
ALTER TABLE workforce.benefit_deduction_results ENABLE ROW LEVEL SECURITY;
ALTER TABLE workforce.benefit_deduction_results FORCE ROW LEVEL SECURITY;
CREATE POLICY organization_isolation ON workforce.benefit_deduction_results
  USING (organization_id = nullif(current_setting('app.organization_id', true), '')::uuid)
  WITH CHECK (organization_id = nullif(current_setting('app.organization_id', true), '')::uuid);

GRANT SELECT, INSERT ON workforce.benefit_deduction_instructions, workforce.benefit_deduction_results TO wyatt_app;
