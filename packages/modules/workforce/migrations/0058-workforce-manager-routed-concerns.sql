ALTER TABLE workforce.employee_manager_concerns ADD COLUMN routed_by text;
ALTER TABLE workforce.employee_manager_concerns
  ADD CONSTRAINT employee_manager_concerns_route_separation
  CHECK (routed_by IS NULL OR routed_by NOT IN (reporter_principal_id, manager_id, contact_principal_id));
