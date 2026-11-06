ALTER TABLE workforce.future_employee_assignments
  ALTER COLUMN manager_id TYPE text USING manager_id::text;
