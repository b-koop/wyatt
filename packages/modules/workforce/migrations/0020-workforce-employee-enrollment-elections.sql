ALTER TABLE workforce.employee_enrollment_offers
  ADD COLUMN election_effective_on date,
  ADD COLUMN confirmation_required boolean,
  ADD CONSTRAINT employee_enrollment_election_terms_check
    CHECK ((election_effective_on IS NULL) = (confirmation_required IS NULL));

CREATE TABLE workforce.employee_enrollment_elections (
  organization_id uuid NOT NULL,
  enrollment_id uuid NOT NULL,
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  option_code text NOT NULL CHECK (length(btrim(option_code)) > 0),
  submitted_at timestamptz NOT NULL,
  PRIMARY KEY (organization_id, enrollment_id),
  UNIQUE (organization_id, id),
  FOREIGN KEY (organization_id, enrollment_id)
    REFERENCES workforce.employee_enrollment_offers (organization_id, id) ON DELETE CASCADE
);

ALTER TABLE workforce.employee_enrollment_elections OWNER TO wyatt_owner;
ALTER TABLE workforce.employee_enrollment_elections ENABLE ROW LEVEL SECURITY;
ALTER TABLE workforce.employee_enrollment_elections FORCE ROW LEVEL SECURITY;
CREATE POLICY organization_isolation ON workforce.employee_enrollment_elections
  USING (organization_id = nullif(current_setting('app.organization_id', true), '')::uuid)
  WITH CHECK (organization_id = nullif(current_setting('app.organization_id', true), '')::uuid);
GRANT SELECT, INSERT ON workforce.employee_enrollment_elections TO wyatt_app;
