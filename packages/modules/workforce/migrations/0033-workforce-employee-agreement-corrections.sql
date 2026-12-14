CREATE TABLE workforce.employee_agreement_corrections (
  organization_id uuid NOT NULL,
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  agreement_id uuid NOT NULL,
  affected_terms jsonb NOT NULL CHECK (
    jsonb_typeof(affected_terms) = 'array' AND jsonb_array_length(affected_terms) BETWEEN 1 AND 25
  ),
  proposed_at timestamptz NOT NULL,
  proposed_by text NOT NULL,
  PRIMARY KEY (organization_id, id),
  FOREIGN KEY (organization_id, agreement_id)
    REFERENCES workforce.employee_agreement_progress (organization_id, id)
);

ALTER TABLE workforce.employee_agreement_corrections OWNER TO wyatt_owner;
ALTER TABLE workforce.employee_agreement_corrections ENABLE ROW LEVEL SECURITY;
ALTER TABLE workforce.employee_agreement_corrections FORCE ROW LEVEL SECURITY;
CREATE POLICY organization_isolation ON workforce.employee_agreement_corrections
  USING (organization_id = nullif(current_setting('app.organization_id', true), '')::uuid)
  WITH CHECK (organization_id = nullif(current_setting('app.organization_id', true), '')::uuid);

GRANT SELECT, INSERT ON workforce.employee_agreement_corrections TO wyatt_app;
