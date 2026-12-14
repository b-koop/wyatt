CREATE TABLE workforce.agreement_retention_schedules (
  organization_id uuid NOT NULL,
  document_id uuid NOT NULL,
  review_on date NOT NULL,
  policy_reference text NOT NULL CHECK (char_length(btrim(policy_reference)) BETWEEN 1 AND 1000),
  preservation text NOT NULL CHECK (preservation IN ('required', 'not_specified')),
  recorded_at timestamptz NOT NULL,
  recorded_by text NOT NULL,
  PRIMARY KEY (organization_id, document_id),
  FOREIGN KEY (organization_id, document_id)
    REFERENCES workforce.agreement_documents (organization_id, id)
);

ALTER TABLE workforce.agreement_retention_schedules OWNER TO wyatt_owner;
ALTER TABLE workforce.agreement_retention_schedules ENABLE ROW LEVEL SECURITY;
ALTER TABLE workforce.agreement_retention_schedules FORCE ROW LEVEL SECURITY;
CREATE POLICY organization_isolation ON workforce.agreement_retention_schedules
  USING (organization_id = nullif(current_setting('app.organization_id', true), '')::uuid)
  WITH CHECK (organization_id = nullif(current_setting('app.organization_id', true), '')::uuid);

GRANT SELECT, INSERT ON workforce.agreement_retention_schedules TO wyatt_app;
GRANT UPDATE (review_on, policy_reference, preservation, recorded_at, recorded_by)
  ON workforce.agreement_retention_schedules TO wyatt_app;
