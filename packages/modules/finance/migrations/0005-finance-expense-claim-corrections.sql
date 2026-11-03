ALTER TABLE finance.expense_claim_history
  DROP CONSTRAINT expense_claim_history_event_type_check,
  ADD CONSTRAINT finance_expense_claim_history_event_type_check
    CHECK (event_type IN ('submitted', 'returned', 'corrected')),
  DROP CONSTRAINT expense_claim_history_check,
  ADD CONSTRAINT finance_expense_claim_history_event_state_check
    CHECK (
      (event_type = 'submitted' AND review_status = 'pending_review' AND return_reason IS NULL)
      OR (event_type = 'returned' AND review_status = 'returned' AND return_reason IS NOT NULL)
      OR (event_type = 'corrected' AND review_status = 'pending_review' AND return_reason IS NULL)
    );
