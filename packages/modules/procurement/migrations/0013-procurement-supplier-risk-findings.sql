CREATE TABLE procurement.supplier_risk_findings (
  organization_id uuid NOT NULL,
  finding_reference text NOT NULL CHECK (length(btrim(finding_reference)) > 0),
  supplier_id uuid NOT NULL,
  reviewer_principal_id text NOT NULL CHECK (length(btrim(reviewer_principal_id)) > 0),
  allegation text NOT NULL CHECK (length(btrim(allegation)) > 0),
  evidence_references jsonb NOT NULL CHECK (jsonb_typeof(evidence_references) = 'array' AND jsonb_array_length(evidence_references) > 0),
  planned_assessment text NOT NULL CHECK (length(btrim(planned_assessment)) > 0),
  recorded_by text NOT NULL,
  recorded_at timestamptz NOT NULL,
  PRIMARY KEY (organization_id, finding_reference),
  FOREIGN KEY (organization_id, supplier_id) REFERENCES procurement.supplier_proposals(organization_id, id) ON DELETE CASCADE
);

ALTER TABLE procurement.supplier_risk_findings ENABLE ROW LEVEL SECURITY;
ALTER TABLE procurement.supplier_risk_findings FORCE ROW LEVEL SECURITY;
CREATE POLICY procurement_supplier_risk_finding_scope ON procurement.supplier_risk_findings
  USING (organization_id = NULLIF(current_setting('app.organization_id', true), '')::uuid)
  WITH CHECK (organization_id = NULLIF(current_setting('app.organization_id', true), '')::uuid);
GRANT SELECT, INSERT ON procurement.supplier_risk_findings TO wyatt_app;
