CREATE TABLE workforce.agreement_documents (
  organization_id uuid NOT NULL,
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  agreement_term_id uuid NOT NULL,
  content text NOT NULL CHECK (char_length(btrim(content)) BETWEEN 1 AND 20000),
  recorded_at timestamptz NOT NULL,
  recorded_by text NOT NULL,
  PRIMARY KEY (organization_id, id),
  FOREIGN KEY (organization_id, agreement_term_id)
    REFERENCES workforce.agreement_terms (organization_id, id)
);

ALTER TABLE workforce.agreement_documents OWNER TO wyatt_owner;
ALTER TABLE workforce.agreement_documents ENABLE ROW LEVEL SECURITY;
ALTER TABLE workforce.agreement_documents FORCE ROW LEVEL SECURITY;
CREATE POLICY organization_isolation ON workforce.agreement_documents
  USING (organization_id = nullif(current_setting('app.organization_id', true), '')::uuid)
  WITH CHECK (organization_id = nullif(current_setting('app.organization_id', true), '')::uuid);

GRANT SELECT, INSERT ON workforce.agreement_documents TO wyatt_app;
