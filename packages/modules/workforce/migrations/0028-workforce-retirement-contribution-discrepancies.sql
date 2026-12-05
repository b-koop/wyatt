CREATE TABLE workforce.retirement_contribution_discrepancies (
  organization_id uuid NOT NULL,
  withholding_id uuid NOT NULL,
  observed_amount_minor integer CHECK (observed_amount_minor >= 0),
  observation_reference text NOT NULL,
  investigator_principal_id text NOT NULL,
  opened_at timestamptz NOT NULL,
  opened_by text NOT NULL,
  PRIMARY KEY (organization_id, withholding_id),
  FOREIGN KEY (organization_id, withholding_id)
    REFERENCES workforce.retirement_withholdings (organization_id, id) ON DELETE CASCADE
);

CREATE TABLE workforce.retirement_contribution_corrections (
  organization_id uuid NOT NULL,
  withholding_id uuid NOT NULL,
  confirmed_by text NOT NULL,
  confirmed_at timestamptz NOT NULL,
  PRIMARY KEY (organization_id, withholding_id),
  FOREIGN KEY (organization_id, withholding_id)
    REFERENCES workforce.retirement_contribution_discrepancies (organization_id, withholding_id) ON DELETE CASCADE,
  FOREIGN KEY (organization_id, withholding_id)
    REFERENCES workforce.retirement_deposit_receipts (organization_id, withholding_id) ON DELETE CASCADE
);

ALTER TABLE workforce.retirement_contribution_discrepancies OWNER TO wyatt_owner;
ALTER TABLE workforce.retirement_contribution_discrepancies ENABLE ROW LEVEL SECURITY;
ALTER TABLE workforce.retirement_contribution_discrepancies FORCE ROW LEVEL SECURITY;
CREATE POLICY organization_isolation ON workforce.retirement_contribution_discrepancies
  USING (organization_id = nullif(current_setting('app.organization_id', true), '')::uuid)
  WITH CHECK (organization_id = nullif(current_setting('app.organization_id', true), '')::uuid);

ALTER TABLE workforce.retirement_contribution_corrections OWNER TO wyatt_owner;
ALTER TABLE workforce.retirement_contribution_corrections ENABLE ROW LEVEL SECURITY;
ALTER TABLE workforce.retirement_contribution_corrections FORCE ROW LEVEL SECURITY;
CREATE POLICY organization_isolation ON workforce.retirement_contribution_corrections
  USING (organization_id = nullif(current_setting('app.organization_id', true), '')::uuid)
  WITH CHECK (organization_id = nullif(current_setting('app.organization_id', true), '')::uuid);

GRANT SELECT, INSERT ON workforce.retirement_contribution_discrepancies, workforce.retirement_contribution_corrections TO wyatt_app;
