CREATE TABLE workforce.employee_enrollment_offers (
  organization_id uuid NOT NULL,
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  employee_profile_id uuid NOT NULL,
  plan_name text NOT NULL,
  plan_document_reference text NOT NULL,
  eligibility_terms text NOT NULL,
  options jsonb NOT NULL CHECK (jsonb_typeof(options) = 'array'),
  opens_on date NOT NULL,
  election_deadline date NOT NULL CHECK (election_deadline >= opens_on),
  published_at timestamptz NOT NULL,
  published_by text NOT NULL,
  PRIMARY KEY (organization_id, id),
  FOREIGN KEY (organization_id, employee_profile_id)
    REFERENCES workforce.employee_profile_account_links (organization_id, employee_profile_id) ON DELETE CASCADE
);

ALTER TABLE workforce.employee_enrollment_offers OWNER TO wyatt_owner;
ALTER TABLE workforce.employee_enrollment_offers ENABLE ROW LEVEL SECURITY;
ALTER TABLE workforce.employee_enrollment_offers FORCE ROW LEVEL SECURITY;
CREATE POLICY organization_isolation ON workforce.employee_enrollment_offers
  USING (organization_id = nullif(current_setting('app.organization_id', true), '')::uuid)
  WITH CHECK (organization_id = nullif(current_setting('app.organization_id', true), '')::uuid);
GRANT SELECT, INSERT ON workforce.employee_enrollment_offers TO wyatt_app;
