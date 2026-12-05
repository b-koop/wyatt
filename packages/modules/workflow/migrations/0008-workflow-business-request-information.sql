CREATE TABLE workflow.business_request_information (
  organization_id uuid NOT NULL,
  id uuid NOT NULL,
  approval_request_id uuid NOT NULL,
  question text NOT NULL CHECK (length(btrim(question)) > 0),
  asked_by uuid NOT NULL,
  asked_at timestamptz NOT NULL,
  response text CHECK (length(btrim(response)) > 0),
  answered_at timestamptz,
  CHECK ((response IS NULL) = (answered_at IS NULL)),
  PRIMARY KEY (organization_id, id),
  FOREIGN KEY (organization_id, approval_request_id)
    REFERENCES workflow.approval_policy_requests(organization_id, id) ON DELETE CASCADE
);

CREATE UNIQUE INDEX workflow_business_request_open_question
  ON workflow.business_request_information (organization_id, approval_request_id)
  WHERE answered_at IS NULL;

ALTER TABLE workflow.business_request_information ENABLE ROW LEVEL SECURITY;
ALTER TABLE workflow.business_request_information FORCE ROW LEVEL SECURITY;
CREATE POLICY workflow_business_request_information_scope ON workflow.business_request_information
  USING (organization_id = NULLIF(current_setting('app.organization_id', true), '')::uuid)
  WITH CHECK (organization_id = NULLIF(current_setting('app.organization_id', true), '')::uuid);
GRANT SELECT, INSERT ON workflow.business_request_information TO wyatt_app;
GRANT UPDATE (response, answered_at) ON workflow.business_request_information TO wyatt_app;
