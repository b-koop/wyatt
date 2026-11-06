CREATE SCHEMA IF NOT EXISTS procurement;

CREATE TABLE procurement.business_need_requests (
  organization_id uuid NOT NULL REFERENCES organization.workspaces(organization_id) ON DELETE CASCADE,
  id uuid NOT NULL,
  item text NOT NULL CHECK (length(btrim(item)) > 0 AND item !~ '[[:cntrl:]]'),
  quantity integer NOT NULL CHECK (quantity > 0),
  work_site text NOT NULL CHECK (length(btrim(work_site)) > 0 AND work_site !~ '[[:cntrl:]]'),
  requested_delivery_date date NOT NULL,
  purpose text NOT NULL CHECK (length(btrim(purpose)) > 0 AND purpose !~ '[[:cntrl:]]'),
  requester_principal_id text NOT NULL CHECK (length(btrim(requester_principal_id)) > 0),
  status text NOT NULL CHECK (status = 'pending_review'),
  created_at timestamptz NOT NULL,
  PRIMARY KEY (organization_id, id)
);

ALTER TABLE procurement.business_need_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE procurement.business_need_requests FORCE ROW LEVEL SECURITY;

CREATE POLICY procurement_business_need_requests_tenant_scope ON procurement.business_need_requests
  USING (organization_id = NULLIF(current_setting('app.organization_id', true), '')::uuid)
  WITH CHECK (organization_id = NULLIF(current_setting('app.organization_id', true), '')::uuid);

GRANT USAGE ON SCHEMA procurement TO wyatt_app;
GRANT SELECT, INSERT ON procurement.business_need_requests TO wyatt_app;
