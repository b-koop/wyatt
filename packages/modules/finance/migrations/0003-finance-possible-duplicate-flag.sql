ALTER TABLE finance.expense_claims
  ADD COLUMN possible_duplicate boolean NOT NULL DEFAULT false;

CREATE INDEX finance_expense_claims_duplicate_lookup_idx
  ON finance.expense_claims (organization_id, employee_principal_id, transaction_date, currency, amount);
