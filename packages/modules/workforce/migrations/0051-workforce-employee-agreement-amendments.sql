CREATE TABLE workforce.employee_agreement_amendments (
  organization_id uuid NOT NULL,
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  agreement_id uuid NOT NULL,
  proposed_terms text NOT NULL CHECK (char_length(btrim(proposed_terms)) BETWEEN 1 AND 20000),
  proposed_at timestamptz NOT NULL,
  proposed_by text NOT NULL,
  PRIMARY KEY (organization_id, id),
  FOREIGN KEY (organization_id, agreement_id)
    REFERENCES workforce.employee_agreement_responses (organization_id, agreement_id)
);

CREATE TABLE workforce.employee_amendment_publications (
  organization_id uuid NOT NULL,
  amendment_id uuid NOT NULL,
  published_at timestamptz NOT NULL,
  published_by text NOT NULL,
  PRIMARY KEY (organization_id, amendment_id),
  FOREIGN KEY (organization_id, amendment_id)
    REFERENCES workforce.employee_agreement_amendments (organization_id, id)
);

ALTER TABLE workforce.employee_agreement_amendments OWNER TO wyatt_owner;
ALTER TABLE workforce.employee_agreement_amendments ENABLE ROW LEVEL SECURITY;
ALTER TABLE workforce.employee_agreement_amendments FORCE ROW LEVEL SECURITY;
CREATE POLICY organization_isolation ON workforce.employee_agreement_amendments
  USING (organization_id = nullif(current_setting('app.organization_id', true), '')::uuid)
  WITH CHECK (organization_id = nullif(current_setting('app.organization_id', true), '')::uuid);

ALTER TABLE workforce.employee_amendment_publications OWNER TO wyatt_owner;
ALTER TABLE workforce.employee_amendment_publications ENABLE ROW LEVEL SECURITY;
ALTER TABLE workforce.employee_amendment_publications FORCE ROW LEVEL SECURITY;
CREATE POLICY organization_isolation ON workforce.employee_amendment_publications
  USING (organization_id = nullif(current_setting('app.organization_id', true), '')::uuid)
  WITH CHECK (organization_id = nullif(current_setting('app.organization_id', true), '')::uuid);

GRANT SELECT, INSERT ON workforce.employee_agreement_amendments, workforce.employee_amendment_publications TO wyatt_app;
