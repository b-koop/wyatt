CREATE TABLE talent.performance_record_corrections (
  organization_id uuid NOT NULL REFERENCES organization.workspaces(organization_id) ON DELETE CASCADE,
  id uuid NOT NULL,
  record_reference text NOT NULL CHECK (length(btrim(record_reference)) > 0 AND record_reference !~ '[[:cntrl:]]'),
  previous_statement text NOT NULL CHECK (length(btrim(previous_statement)) > 0 AND previous_statement !~ '[[:cntrl:]]'),
  corrected_statement text NOT NULL CHECK (length(btrim(corrected_statement)) > 0 AND corrected_statement !~ '[[:cntrl:]]'),
  corrected_by_principal_id text NOT NULL CHECK (length(btrim(corrected_by_principal_id)) > 0 AND corrected_by_principal_id !~ '[[:cntrl:]]'),
  recorded_at timestamptz NOT NULL,
  PRIMARY KEY (organization_id, id)
);

ALTER TABLE talent.performance_record_corrections ENABLE ROW LEVEL SECURITY;
ALTER TABLE talent.performance_record_corrections FORCE ROW LEVEL SECURITY;

CREATE POLICY talent_performance_record_corrections_tenant_scope ON talent.performance_record_corrections
  USING (organization_id = NULLIF(current_setting('app.organization_id', true), '')::uuid)
  WITH CHECK (organization_id = NULLIF(current_setting('app.organization_id', true), '')::uuid);

GRANT SELECT, INSERT ON talent.performance_record_corrections TO wyatt_app;
