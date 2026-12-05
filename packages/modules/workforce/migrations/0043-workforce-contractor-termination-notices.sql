CREATE TABLE workforce.contractor_termination_notices (
  organization_id uuid NOT NULL,
  proposal_id uuid NOT NULL,
  notice_text text NOT NULL CHECK (char_length(btrim(notice_text)) BETWEEN 1 AND 4000),
  published_at timestamptz NOT NULL,
  published_by text NOT NULL,
  PRIMARY KEY (organization_id, proposal_id),
  FOREIGN KEY (organization_id, proposal_id)
    REFERENCES workforce.agreement_termination_proposals (organization_id, id)
);

ALTER TABLE workforce.contractor_termination_notices OWNER TO wyatt_owner;
ALTER TABLE workforce.contractor_termination_notices ENABLE ROW LEVEL SECURITY;
ALTER TABLE workforce.contractor_termination_notices FORCE ROW LEVEL SECURITY;
CREATE POLICY organization_isolation ON workforce.contractor_termination_notices
  USING (organization_id = nullif(current_setting('app.organization_id', true), '')::uuid)
  WITH CHECK (organization_id = nullif(current_setting('app.organization_id', true), '')::uuid);

GRANT SELECT, INSERT ON workforce.contractor_termination_notices TO wyatt_app;
