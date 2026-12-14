CREATE TABLE workforce.benefit_election_disputes (
  organization_id uuid NOT NULL,
  election_id uuid NOT NULL,
  explanation text NOT NULL CHECK (char_length(btrim(explanation)) BETWEEN 1 AND 2000),
  submitted_at timestamptz NOT NULL,
  PRIMARY KEY (organization_id, election_id),
  FOREIGN KEY (organization_id, election_id)
    REFERENCES workforce.employee_enrollment_elections (organization_id, id) ON DELETE CASCADE
);

CREATE TABLE workforce.benefit_election_dispute_decisions (
  organization_id uuid NOT NULL,
  election_id uuid NOT NULL,
  outcome text NOT NULL CHECK (outcome IN ('corrected', 'upheld')),
  reason text NOT NULL CHECK (char_length(btrim(reason)) BETWEEN 1 AND 2000),
  corrected_option_code text,
  next_review_path text,
  decided_at timestamptz NOT NULL,
  decided_by text NOT NULL,
  PRIMARY KEY (organization_id, election_id),
  FOREIGN KEY (organization_id, election_id)
    REFERENCES workforce.benefit_election_disputes (organization_id, election_id) ON DELETE CASCADE,
  CHECK (
    (outcome = 'corrected' AND corrected_option_code IS NOT NULL AND next_review_path IS NULL)
    OR (outcome = 'upheld' AND corrected_option_code IS NULL AND next_review_path IS NOT NULL)
  )
);

ALTER TABLE workforce.benefit_election_disputes OWNER TO wyatt_owner;
ALTER TABLE workforce.benefit_election_disputes ENABLE ROW LEVEL SECURITY;
ALTER TABLE workforce.benefit_election_disputes FORCE ROW LEVEL SECURITY;
CREATE POLICY organization_isolation ON workforce.benefit_election_disputes
  USING (organization_id = nullif(current_setting('app.organization_id', true), '')::uuid)
  WITH CHECK (organization_id = nullif(current_setting('app.organization_id', true), '')::uuid);

ALTER TABLE workforce.benefit_election_dispute_decisions OWNER TO wyatt_owner;
ALTER TABLE workforce.benefit_election_dispute_decisions ENABLE ROW LEVEL SECURITY;
ALTER TABLE workforce.benefit_election_dispute_decisions FORCE ROW LEVEL SECURITY;
CREATE POLICY organization_isolation ON workforce.benefit_election_dispute_decisions
  USING (organization_id = nullif(current_setting('app.organization_id', true), '')::uuid)
  WITH CHECK (organization_id = nullif(current_setting('app.organization_id', true), '')::uuid);

GRANT SELECT, INSERT ON workforce.benefit_election_disputes, workforce.benefit_election_dispute_decisions TO wyatt_app;
