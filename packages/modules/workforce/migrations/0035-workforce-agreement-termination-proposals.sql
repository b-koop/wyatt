CREATE TABLE workforce.agreement_termination_proposals (
  organization_id uuid NOT NULL,
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  agreement_term_id uuid NOT NULL,
  proposed_ends_on date NOT NULL,
  reason text NOT NULL CHECK (char_length(btrim(reason)) BETWEEN 1 AND 2000),
  proposed_at timestamptz NOT NULL,
  proposed_by text NOT NULL,
  PRIMARY KEY (organization_id, id),
  FOREIGN KEY (organization_id, agreement_term_id)
    REFERENCES workforce.agreement_terms (organization_id, id)
);

ALTER TABLE workforce.agreement_termination_proposals OWNER TO wyatt_owner;
ALTER TABLE workforce.agreement_termination_proposals ENABLE ROW LEVEL SECURITY;
ALTER TABLE workforce.agreement_termination_proposals FORCE ROW LEVEL SECURITY;
CREATE POLICY organization_isolation ON workforce.agreement_termination_proposals
  USING (organization_id = nullif(current_setting('app.organization_id', true), '')::uuid)
  WITH CHECK (organization_id = nullif(current_setting('app.organization_id', true), '')::uuid);

GRANT SELECT, INSERT ON workforce.agreement_termination_proposals TO wyatt_app;
