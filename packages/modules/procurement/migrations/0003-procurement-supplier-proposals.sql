CREATE TABLE procurement.supplier_proposals (
  organization_id uuid NOT NULL REFERENCES organization.workspaces(organization_id) ON DELETE CASCADE,
  id uuid NOT NULL,
  proposed_by_principal_id text NOT NULL CHECK (length(btrim(proposed_by_principal_id)) > 0),
  business_identity text NOT NULL CHECK (length(btrim(business_identity)) > 0 AND business_identity !~ '[[:cntrl:]]'),
  contact_details text NOT NULL CHECK (length(btrim(contact_details)) > 0 AND contact_details !~ '[[:cntrl:]]'),
  status text NOT NULL CHECK (status = 'proposed'),
  proposed_at timestamptz NOT NULL,
  PRIMARY KEY (organization_id, id)
);

ALTER TABLE procurement.supplier_proposals ENABLE ROW LEVEL SECURITY;
ALTER TABLE procurement.supplier_proposals FORCE ROW LEVEL SECURITY;

CREATE POLICY supplier_proposals_organization_isolation
  ON procurement.supplier_proposals
  USING (organization_id = NULLIF(current_setting('app.organization_id', true), '')::uuid)
  WITH CHECK (organization_id = NULLIF(current_setting('app.organization_id', true), '')::uuid);

GRANT SELECT, INSERT ON procurement.supplier_proposals TO wyatt_app;
