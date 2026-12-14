ALTER TABLE workforce.employee_profile_status_history
  ADD COLUMN decision_date date,
  ADD COLUMN affected_assignment_ids uuid[],
  ADD CONSTRAINT employee_status_history_late_evidence_check CHECK (
    (decision_date IS NULL AND affected_assignment_ids IS NULL)
    OR (decision_date IS NOT NULL AND affected_assignment_ids IS NOT NULL
      AND decision_date <= (recorded_at AT TIME ZONE 'UTC')::date
      AND effective_date < (recorded_at AT TIME ZONE 'UTC')::date)
  );
