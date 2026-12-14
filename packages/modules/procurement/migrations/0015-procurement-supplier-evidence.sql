CREATE TABLE procurement.supplier_evidence (
  organization_id uuid NOT NULL,
  supplier_id uuid NOT NULL,
  evidence_reference text NOT NULL CHECK (length(btrim(evidence_reference)) > 0),
  evidence_type text NOT NULL CHECK (length(btrim(evidence_type)) > 0),
  required boolean NOT NULL,
  valid_through date NOT NULL,
  recorded_by text NOT NULL,
  recorded_at timestamptz NOT NULL,
  PRIMARY KEY (organization_id, supplier_id, evidence_reference),
  FOREIGN KEY (organization_id, supplier_id)
    REFERENCES procurement.supplier_proposals(organization_id, id) ON DELETE CASCADE
);

ALTER TABLE procurement.supplier_evidence ENABLE ROW LEVEL SECURITY;
ALTER TABLE procurement.supplier_evidence FORCE ROW LEVEL SECURITY;
CREATE POLICY procurement_supplier_evidence_scope ON procurement.supplier_evidence
  USING (organization_id = NULLIF(current_setting('app.organization_id', true), '')::uuid)
  WITH CHECK (organization_id = NULLIF(current_setting('app.organization_id', true), '')::uuid);
GRANT SELECT, INSERT ON procurement.supplier_evidence TO wyatt_app;
