CREATE TABLE workforce.agreement_terms (
  organization_id uuid NOT NULL,
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  employee_agreement_id uuid,
  contractor_profile_id uuid,
  ends_on date NOT NULL,
  recorded_at timestamptz NOT NULL,
  recorded_by text NOT NULL,
  PRIMARY KEY (organization_id, id),
  CHECK (num_nonnulls(employee_agreement_id, contractor_profile_id) = 1),
  FOREIGN KEY (organization_id, employee_agreement_id)
    REFERENCES workforce.employee_agreement_progress (organization_id, id),
  FOREIGN KEY (organization_id, contractor_profile_id)
    REFERENCES workforce.contractor_profiles (organization_id, id)
);

CREATE TABLE workforce.agreement_renewal_reviews (
  organization_id uuid NOT NULL,
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  agreement_term_id uuid NOT NULL,
  proposed_ends_on date,
  reminder_on date,
  reviewed_at timestamptz NOT NULL,
  reviewed_by text NOT NULL,
  PRIMARY KEY (organization_id, id),
  FOREIGN KEY (organization_id, agreement_term_id)
    REFERENCES workforce.agreement_terms (organization_id, id)
);

ALTER TABLE workforce.agreement_terms OWNER TO wyatt_owner;
ALTER TABLE workforce.agreement_terms ENABLE ROW LEVEL SECURITY;
ALTER TABLE workforce.agreement_terms FORCE ROW LEVEL SECURITY;
CREATE POLICY organization_isolation ON workforce.agreement_terms
  USING (organization_id = nullif(current_setting('app.organization_id', true), '')::uuid)
  WITH CHECK (organization_id = nullif(current_setting('app.organization_id', true), '')::uuid);

ALTER TABLE workforce.agreement_renewal_reviews OWNER TO wyatt_owner;
ALTER TABLE workforce.agreement_renewal_reviews ENABLE ROW LEVEL SECURITY;
ALTER TABLE workforce.agreement_renewal_reviews FORCE ROW LEVEL SECURITY;
CREATE POLICY organization_isolation ON workforce.agreement_renewal_reviews
  USING (organization_id = nullif(current_setting('app.organization_id', true), '')::uuid)
  WITH CHECK (organization_id = nullif(current_setting('app.organization_id', true), '')::uuid);

GRANT SELECT, INSERT ON workforce.agreement_terms, workforce.agreement_renewal_reviews TO wyatt_app;
