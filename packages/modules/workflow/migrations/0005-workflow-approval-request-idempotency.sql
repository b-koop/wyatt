CREATE UNIQUE INDEX workflow_approval_requests_subject_requirement_unique
  ON workflow.approval_requests (organization_id, action, subject_id, requirement_id);
