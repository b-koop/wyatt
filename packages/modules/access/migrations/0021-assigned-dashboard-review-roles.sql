ALTER TABLE access.workspace_role_events
  DROP CONSTRAINT workspace_role_events_role_id_check,
  ADD CONSTRAINT workspace_role_events_role_id_check
    CHECK (role_id IN ('employee', 'hr-reviewer', 'line-manager', 'equipment-reviewer'));
