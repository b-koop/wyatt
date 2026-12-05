CREATE TABLE workforce.benefit_eligibility_reviews (
  organization_id uuid NOT NULL,
  enrollment_id uuid NOT NULL,
  status_change_id uuid NOT NULL,
  outcome text NOT NULL CHECK (outcome IN ('eligible', 'ineligible')),
  effective_on date NOT NULL,
  rationale text NOT NULL CHECK (char_length(btrim(rationale)) BETWEEN 1 AND 2000),
  reviewed_at timestamptz NOT NULL,
  reviewed_by text NOT NULL,
  PRIMARY KEY (organization_id, enrollment_id, status_change_id),
  FOREIGN KEY (organization_id, enrollment_id)
    REFERENCES workforce.employee_enrollment_offers (organization_id, id) ON DELETE CASCADE,
  FOREIGN KEY (organization_id, status_change_id)
    REFERENCES workforce.employee_profile_status_history (organization_id, id) ON DELETE CASCADE
);

ALTER TABLE workforce.benefit_eligibility_reviews OWNER TO wyatt_owner;
ALTER TABLE workforce.benefit_eligibility_reviews ENABLE ROW LEVEL SECURITY;
ALTER TABLE workforce.benefit_eligibility_reviews FORCE ROW LEVEL SECURITY;
CREATE POLICY organization_isolation ON workforce.benefit_eligibility_reviews
  USING (organization_id = nullif(current_setting('app.organization_id', true), '')::uuid)
  WITH CHECK (organization_id = nullif(current_setting('app.organization_id', true), '')::uuid);
GRANT SELECT, INSERT ON workforce.benefit_eligibility_reviews TO wyatt_app;
