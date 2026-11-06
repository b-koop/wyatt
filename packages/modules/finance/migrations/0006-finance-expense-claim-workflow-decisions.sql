ALTER TABLE finance.expense_claim_history
  DROP CONSTRAINT finance_expense_claim_history_event_type_check,
  DROP CONSTRAINT expense_claim_history_review_status_check,
  DROP CONSTRAINT finance_expense_claim_history_event_state_check;

ALTER TABLE finance.expense_claim_history
  ADD COLUMN decision_reasons jsonb NOT NULL DEFAULT '[]'::jsonb
    CHECK (jsonb_typeof(decision_reasons) = 'array'),
  ADD CONSTRAINT finance_expense_claim_history_event_type_check
    CHECK (event_type IN ('submitted', 'returned', 'corrected', 'approved', 'rejected')),
  ADD CONSTRAINT finance_expense_claim_history_review_status_check
    CHECK (review_status IN ('pending_review', 'returned', 'approved', 'rejected')),
  ADD CONSTRAINT finance_expense_claim_history_check CHECK (
    (event_type = 'submitted' AND review_status = 'pending_review' AND return_reason IS NULL AND decision_reasons = '[]'::jsonb)
    OR (event_type = 'returned' AND review_status = 'returned' AND return_reason IS NOT NULL AND decision_reasons = '[]'::jsonb)
    OR (event_type = 'corrected' AND review_status = 'pending_review' AND return_reason IS NULL AND decision_reasons = '[]'::jsonb)
    OR (event_type IN ('approved', 'rejected') AND review_status = event_type AND return_reason IS NULL AND jsonb_array_length(decision_reasons) > 0)
  );
