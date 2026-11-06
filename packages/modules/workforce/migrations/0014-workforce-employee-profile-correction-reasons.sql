ALTER TABLE workforce.employee_profile_correction_requests
  ADD COLUMN IF NOT EXISTS decision_reasons text[];
ALTER TABLE workforce.employee_profile_correction_requests NO FORCE ROW LEVEL SECURITY;

UPDATE workforce.employee_profile_correction_requests
SET decision_reasons = ARRAY[decision_reason]
WHERE decision_reason IS NOT NULL;
ALTER TABLE workforce.employee_profile_correction_requests FORCE ROW LEVEL SECURITY;

ALTER TABLE workforce.employee_profile_correction_requests
  DROP CONSTRAINT employee_profile_correction_requests_decision_fields_check,
  DROP COLUMN decision_reason,
  ADD CONSTRAINT employee_profile_correction_requests_decision_fields_check
    CHECK (
      (status = 'pending' AND decision_reasons IS NULL AND decided_by_principal_id IS NULL AND decided_at IS NULL)
      OR
      (status IN ('corrected', 'declined')
        AND decision_reasons IS NOT NULL
        AND cardinality(decision_reasons) > 0
        AND array_position(decision_reasons, NULL) IS NULL
        AND array_position(decision_reasons, '') IS NULL
        AND decided_by_principal_id IS NOT NULL AND length(trim(decided_by_principal_id)) > 0
        AND decided_at IS NOT NULL)
    );

GRANT UPDATE (decision_reasons)
  ON workforce.employee_profile_correction_requests TO wyatt_app;
