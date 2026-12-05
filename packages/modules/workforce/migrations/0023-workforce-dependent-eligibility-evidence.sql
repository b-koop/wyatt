CREATE TABLE workforce.dependent_eligibility_evidence (
  organization_id uuid NOT NULL,
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  election_id uuid NOT NULL,
  declaration text NOT NULL CHECK (char_length(btrim(declaration)) BETWEEN 1 AND 2000),
  submitted_at timestamptz NOT NULL,
  PRIMARY KEY (organization_id, id),
  FOREIGN KEY (organization_id, election_id)
    REFERENCES workforce.employee_enrollment_elections (organization_id, id) ON DELETE CASCADE
);

CREATE TABLE workforce.dependent_eligibility_evidence_reviews (
  organization_id uuid NOT NULL,
  evidence_id uuid NOT NULL,
  outcome text NOT NULL CHECK (outcome IN ('accepted', 'needs_more_information')),
  reason text NOT NULL CHECK (char_length(btrim(reason)) BETWEEN 1 AND 2000),
  reviewed_at timestamptz NOT NULL,
  reviewed_by text NOT NULL,
  PRIMARY KEY (organization_id, evidence_id),
  FOREIGN KEY (organization_id, evidence_id)
    REFERENCES workforce.dependent_eligibility_evidence (organization_id, id) ON DELETE CASCADE
);

ALTER TABLE workforce.dependent_eligibility_evidence OWNER TO wyatt_owner;
ALTER TABLE workforce.dependent_eligibility_evidence ENABLE ROW LEVEL SECURITY;
ALTER TABLE workforce.dependent_eligibility_evidence FORCE ROW LEVEL SECURITY;
CREATE POLICY organization_isolation ON workforce.dependent_eligibility_evidence
  USING (organization_id = nullif(current_setting('app.organization_id', true), '')::uuid)
  WITH CHECK (organization_id = nullif(current_setting('app.organization_id', true), '')::uuid);

ALTER TABLE workforce.dependent_eligibility_evidence_reviews OWNER TO wyatt_owner;
ALTER TABLE workforce.dependent_eligibility_evidence_reviews ENABLE ROW LEVEL SECURITY;
ALTER TABLE workforce.dependent_eligibility_evidence_reviews FORCE ROW LEVEL SECURITY;
CREATE POLICY organization_isolation ON workforce.dependent_eligibility_evidence_reviews
  USING (organization_id = nullif(current_setting('app.organization_id', true), '')::uuid)
  WITH CHECK (organization_id = nullif(current_setting('app.organization_id', true), '')::uuid);

GRANT SELECT, INSERT ON workforce.dependent_eligibility_evidence, workforce.dependent_eligibility_evidence_reviews TO wyatt_app;
