CREATE TABLE workforce.employee_agreement_publications (
  organization_id uuid NOT NULL,
  agreement_id uuid NOT NULL,
  published_at timestamptz NOT NULL,
  published_by text NOT NULL,
  PRIMARY KEY (organization_id, agreement_id),
  FOREIGN KEY (organization_id, agreement_id)
    REFERENCES workforce.employee_agreement_drafts (organization_id, agreement_id)
);

ALTER TABLE workforce.employee_agreement_publications OWNER TO wyatt_owner;
ALTER TABLE workforce.employee_agreement_publications ENABLE ROW LEVEL SECURITY;
ALTER TABLE workforce.employee_agreement_publications FORCE ROW LEVEL SECURITY;
CREATE POLICY organization_isolation ON workforce.employee_agreement_publications
  USING (organization_id = nullif(current_setting('app.organization_id', true), '')::uuid)
  WITH CHECK (organization_id = nullif(current_setting('app.organization_id', true), '')::uuid);

GRANT SELECT, INSERT ON workforce.employee_agreement_publications TO wyatt_app;
