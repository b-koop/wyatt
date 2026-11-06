ALTER TABLE finance.expense_claims
  ADD COLUMN missing_receipt_explanation text;

ALTER TABLE finance.expense_claims
  ADD CONSTRAINT finance_expense_claims_receipt_explanation_check
  CHECK (
    (missing_receipt_explanation IS NULL OR (
      length(btrim(missing_receipt_explanation)) > 0
      AND missing_receipt_explanation !~ '[[:cntrl:]]'
    ))
    AND (receipt_reference IS NOT NULL OR missing_receipt_explanation IS NOT NULL)
  ) NOT VALID;
