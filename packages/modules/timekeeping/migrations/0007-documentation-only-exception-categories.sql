ALTER TABLE timekeeping.time_record_exception_notes
  ADD COLUMN worked_shift_id uuid;

ALTER TABLE timekeeping.time_record_exception_notes
  DROP CONSTRAINT time_record_exception_notes_issue_check,
  ADD CONSTRAINT time_record_exception_notes_issue_check
    CHECK (issue IN ('missing_clock_out', 'duplicate_punch', 'late_submitted_hours', 'shift_differs_from_schedule', 'missing_time_record')),
  DROP CONSTRAINT time_record_exception_notes_target_check,
  ADD CONSTRAINT time_record_exception_notes_target_check CHECK (
    (issue = 'missing_clock_out' AND schedule_shift_id IS NOT NULL AND worked_shift_id IS NULL AND first_worked_shift_id IS NULL AND second_worked_shift_id IS NULL)
    OR (issue = 'missing_time_record' AND schedule_shift_id IS NOT NULL AND worked_shift_id IS NULL AND first_worked_shift_id IS NULL AND second_worked_shift_id IS NULL)
    OR (issue = 'late_submitted_hours' AND schedule_shift_id IS NULL AND worked_shift_id IS NOT NULL AND first_worked_shift_id IS NULL AND second_worked_shift_id IS NULL)
    OR (issue = 'shift_differs_from_schedule' AND schedule_shift_id IS NOT NULL AND worked_shift_id IS NOT NULL AND first_worked_shift_id IS NULL AND second_worked_shift_id IS NULL)
    OR (issue = 'duplicate_punch' AND schedule_shift_id IS NULL AND worked_shift_id IS NULL AND first_worked_shift_id IS NOT NULL AND second_worked_shift_id IS NOT NULL AND first_worked_shift_id <> second_worked_shift_id)
  ),
  ADD CONSTRAINT time_record_exception_notes_worked_shift_fkey FOREIGN KEY (organization_id, worked_shift_id)
    REFERENCES timekeeping.worked_shifts (organization_id, id) ON DELETE CASCADE;
