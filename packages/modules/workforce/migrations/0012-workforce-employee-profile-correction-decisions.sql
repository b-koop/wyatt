ALTER TABLE workforce.employee_profile_correction_requests
  DROP CONSTRAINT employee_profile_correction_requests_status_check,
  ADD COLUMN decision_reason text,
  ADD COLUMN decided_by_principal_id text,
  ADD COLUMN decided_at timestamptz,
  ADD CONSTRAINT employee_profile_correction_requests_status_check
    CHECK (status IN ('pending', 'corrected', 'declined')),
  ADD CONSTRAINT employee_profile_correction_requests_decision_fields_check
    CHECK (
      (status = 'pending' AND decision_reason IS NULL AND decided_by_principal_id IS NULL AND decided_at IS NULL)
      OR
      (status IN ('corrected', 'declined')
        AND decision_reason IS NOT NULL AND length(trim(decision_reason)) > 0
        AND decided_by_principal_id IS NOT NULL AND length(trim(decided_by_principal_id)) > 0
        AND decided_at IS NOT NULL)
    );

GRANT UPDATE (status, decision_reason, decided_by_principal_id, decided_at)
  ON workforce.employee_profile_correction_requests TO wyatt_app;
