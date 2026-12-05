CREATE TABLE workflow.business_request_routes (
  organization_id uuid NOT NULL REFERENCES organization.workspaces(organization_id) ON DELETE CASCADE,
  business_area text NOT NULL CHECK (length(btrim(business_area)) > 0),
  next_step_owner text NOT NULL CHECK (length(btrim(next_step_owner)) > 0),
  configured_by text NOT NULL,
  configured_at timestamptz NOT NULL,
  PRIMARY KEY (organization_id, business_area)
);

CREATE TABLE workflow.business_requests (
  organization_id uuid NOT NULL,
  id uuid NOT NULL,
  requester_principal_id text NOT NULL,
  request_reference text NOT NULL CHECK (length(btrim(request_reference)) > 0),
  business_area text NOT NULL,
  description text NOT NULL CHECK (length(btrim(description)) > 0),
  supporting_information text NOT NULL CHECK (length(btrim(supporting_information)) > 0),
  received_at timestamptz NOT NULL,
  PRIMARY KEY (organization_id, id),
  UNIQUE (organization_id, requester_principal_id, request_reference),
  FOREIGN KEY (organization_id, business_area)
    REFERENCES workflow.business_request_routes(organization_id, business_area) ON DELETE CASCADE
);

ALTER TABLE workflow.business_request_routes ENABLE ROW LEVEL SECURITY;
ALTER TABLE workflow.business_request_routes FORCE ROW LEVEL SECURITY;
CREATE POLICY workflow_business_request_route_scope ON workflow.business_request_routes
  USING (organization_id = NULLIF(current_setting('app.organization_id', true), '')::uuid)
  WITH CHECK (organization_id = NULLIF(current_setting('app.organization_id', true), '')::uuid);

ALTER TABLE workflow.business_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE workflow.business_requests FORCE ROW LEVEL SECURITY;
CREATE POLICY workflow_business_request_scope ON workflow.business_requests
  USING (organization_id = NULLIF(current_setting('app.organization_id', true), '')::uuid)
  WITH CHECK (organization_id = NULLIF(current_setting('app.organization_id', true), '')::uuid);
GRANT SELECT, INSERT ON workflow.business_request_routes, workflow.business_requests TO wyatt_app;
