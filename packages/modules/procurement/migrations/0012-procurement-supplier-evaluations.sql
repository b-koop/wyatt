CREATE TABLE procurement.supplier_evaluations (
  organization_id uuid NOT NULL REFERENCES organization.workspaces(organization_id) ON DELETE CASCADE,
  evaluation_reference text NOT NULL CHECK (length(btrim(evaluation_reference)) > 0),
  evaluation jsonb NOT NULL CHECK (jsonb_typeof(evaluation) = 'object'),
  recorded_by text NOT NULL,
  recorded_at timestamptz NOT NULL,
  PRIMARY KEY (organization_id, evaluation_reference)
);

ALTER TABLE procurement.supplier_evaluations ENABLE ROW LEVEL SECURITY;
ALTER TABLE procurement.supplier_evaluations FORCE ROW LEVEL SECURITY;
CREATE POLICY procurement_supplier_evaluation_scope ON procurement.supplier_evaluations
  USING (organization_id = NULLIF(current_setting('app.organization_id', true), '')::uuid)
  WITH CHECK (organization_id = NULLIF(current_setting('app.organization_id', true), '')::uuid);
GRANT SELECT, INSERT ON procurement.supplier_evaluations TO wyatt_app;
