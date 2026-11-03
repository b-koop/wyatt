ALTER TABLE timekeeping.time_record_exception_notes
  ALTER COLUMN schedule_shift_id DROP NOT NULL,
  ADD COLUMN first_worked_shift_id uuid,
  ADD COLUMN second_worked_shift_id uuid;

ALTER TABLE timekeeping.time_record_exception_notes
  DROP CONSTRAINT time_record_exception_notes_issue_check,
  ADD CONSTRAINT time_record_exception_notes_issue_check
    CHECK (issue IN ('missing_clock_out', 'duplicate_punch')),
  ADD CONSTRAINT time_record_exception_notes_target_check
    CHECK (
      (issue = 'missing_clock_out'
        AND schedule_shift_id IS NOT NULL
        AND first_worked_shift_id IS NULL
        AND second_worked_shift_id IS NULL)
      OR
      (issue = 'duplicate_punch'
        AND schedule_shift_id IS NULL
        AND first_worked_shift_id IS NOT NULL
        AND second_worked_shift_id IS NOT NULL
        AND first_worked_shift_id <> second_worked_shift_id)
    ),
  ADD CONSTRAINT time_record_exception_notes_first_worked_shift_fkey
    FOREIGN KEY (organization_id, first_worked_shift_id)
    REFERENCES timekeeping.worked_shifts (organization_id, id) ON DELETE CASCADE,
  ADD CONSTRAINT time_record_exception_notes_second_worked_shift_fkey
    FOREIGN KEY (organization_id, second_worked_shift_id)
    REFERENCES timekeeping.worked_shifts (organization_id, id) ON DELETE CASCADE;

CREATE INDEX time_record_exception_notes_duplicate_pair_idx
  ON timekeeping.time_record_exception_notes
    (organization_id, first_worked_shift_id, second_worked_shift_id, recorded_at);
