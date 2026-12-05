ALTER TABLE workforce.urgent_safety_alerts
  ADD COLUMN concern_id uuid,
  ADD COLUMN escalated_by text,
  ADD CONSTRAINT urgent_safety_alert_case_scope
    FOREIGN KEY (organization_id, concern_id) REFERENCES workforce.employee_manager_concerns (organization_id, id),
  ADD CONSTRAINT urgent_safety_alert_case_actor
    CHECK ((concern_id IS NULL) = (escalated_by IS NULL));
