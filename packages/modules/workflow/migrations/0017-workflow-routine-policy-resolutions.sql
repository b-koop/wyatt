CREATE TABLE workflow.routine_policy_resolutions (
  organization_id uuid NOT NULL,
  request_id uuid NOT NULL,
  answer text CHECK (char_length(btrim(answer)) BETWEEN 1 AND 4000),
  handoff_business_area text,
  completed_by text NOT NULL,
  completed_at timestamptz NOT NULL,
  PRIMARY KEY (organization_id, request_id),
  CHECK ((answer IS NULL) <> (handoff_business_area IS NULL)),
  FOREIGN KEY (organization_id, request_id) REFERENCES workflow.business_requests (organization_id, id) ON DELETE CASCADE,
  FOREIGN KEY (organization_id, handoff_business_area) REFERENCES workflow.business_request_routes (organization_id, business_area)
);

ALTER TABLE workflow.routine_policy_resolutions ENABLE ROW LEVEL SECURITY;
ALTER TABLE workflow.routine_policy_resolutions FORCE ROW LEVEL SECURITY;
CREATE POLICY workflow_routine_policy_resolution_scope ON workflow.routine_policy_resolutions
  USING (organization_id = NULLIF(current_setting('app.organization_id', true), '')::uuid)
  WITH CHECK (organization_id = NULLIF(current_setting('app.organization_id', true), '')::uuid);

GRANT SELECT, INSERT ON workflow.routine_policy_resolutions TO wyatt_app;
