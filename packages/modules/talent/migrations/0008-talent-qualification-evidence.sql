CREATE TABLE talent.qualification_evidence (
  organization_id uuid NOT NULL REFERENCES organization.workspaces(organization_id) ON DELETE CASCADE,
  id uuid NOT NULL,
  worker_principal_id text NOT NULL CHECK (length(btrim(worker_principal_id)) > 0 AND worker_principal_id !~ '[[:cntrl:]]'),
  qualification text NOT NULL CHECK (length(btrim(qualification)) > 0 AND qualification !~ '[[:cntrl:]]'),
  source_reference text NOT NULL CHECK (length(btrim(source_reference)) > 0 AND source_reference !~ '[[:cntrl:]]'),
  valid_from date NOT NULL,
  valid_until date NOT NULL CHECK (valid_until >= valid_from),
  recorded_by_principal_id text NOT NULL,
  recorded_at timestamptz NOT NULL,
  PRIMARY KEY (organization_id, id)
);

ALTER TABLE talent.qualification_evidence ENABLE ROW LEVEL SECURITY;
ALTER TABLE talent.qualification_evidence FORCE ROW LEVEL SECURITY;
CREATE POLICY talent_qualification_evidence_tenant_scope ON talent.qualification_evidence
  USING (organization_id = NULLIF(current_setting('app.organization_id', true), '')::uuid)
  WITH CHECK (organization_id = NULLIF(current_setting('app.organization_id', true), '')::uuid);

GRANT SELECT, INSERT ON talent.qualification_evidence TO wyatt_app;
