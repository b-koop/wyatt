ALTER TABLE workflow.approval_requirements
  DROP CONSTRAINT approval_requirements_action_check;

ALTER TABLE workflow.approval_requirements
  ADD CONSTRAINT approval_requirements_action_check
  CHECK (action ~ '^[a-z][a-z0-9]*([.][a-z][a-z0-9_-]*)+$');
