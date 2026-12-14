CREATE TABLE workflow.business_request_restricted_information (
  organization_id uuid NOT NULL,
  request_id uuid NOT NULL,
  information text NOT NULL CHECK (length(btrim(information)) > 0 AND information !~ '[[:cntrl:]]'),
  recorded_by text NOT NULL,
  recorded_at timestamptz NOT NULL,
  PRIMARY KEY (organization_id, request_id),
  FOREIGN KEY (organization_id, request_id)
    REFERENCES workflow.business_requests(organization_id, id) ON DELETE CASCADE
);

ALTER TABLE workflow.business_request_restricted_information ENABLE ROW LEVEL SECURITY;
ALTER TABLE workflow.business_request_restricted_information FORCE ROW LEVEL SECURITY;
CREATE POLICY workflow_business_request_restricted_scope ON workflow.business_request_restricted_information
  USING (organization_id = NULLIF(current_setting('app.organization_id', true), '')::uuid)
  WITH CHECK (organization_id = NULLIF(current_setting('app.organization_id', true), '')::uuid);
GRANT SELECT, INSERT ON workflow.business_request_restricted_information TO wyatt_app;
