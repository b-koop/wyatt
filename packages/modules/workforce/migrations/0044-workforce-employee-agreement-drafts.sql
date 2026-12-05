CREATE TABLE workforce.employee_agreement_drafts (
  organization_id uuid NOT NULL,
  agreement_id uuid NOT NULL,
  proposed_role text NOT NULL CHECK (char_length(btrim(proposed_role)) BETWEEN 1 AND 200),
  work_location text NOT NULL CHECK (char_length(btrim(work_location)) BETWEEN 1 AND 200),
  proposed_terms text NOT NULL CHECK (char_length(btrim(proposed_terms)) BETWEEN 1 AND 20000),
  recorded_at timestamptz NOT NULL,
  recorded_by text NOT NULL,
  PRIMARY KEY (organization_id, agreement_id),
  FOREIGN KEY (organization_id, agreement_id)
    REFERENCES workforce.employee_agreement_progress (organization_id, id)
);

ALTER TABLE workforce.employee_agreement_drafts OWNER TO wyatt_owner;
ALTER TABLE workforce.employee_agreement_drafts ENABLE ROW LEVEL SECURITY;
ALTER TABLE workforce.employee_agreement_drafts FORCE ROW LEVEL SECURITY;
CREATE POLICY organization_isolation ON workforce.employee_agreement_drafts
  USING (organization_id = nullif(current_setting('app.organization_id', true), '')::uuid)
  WITH CHECK (organization_id = nullif(current_setting('app.organization_id', true), '')::uuid);

GRANT SELECT, INSERT ON workforce.employee_agreement_drafts TO wyatt_app;
