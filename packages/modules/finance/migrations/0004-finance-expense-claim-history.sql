CREATE TABLE finance.expense_claim_history (
  organization_id uuid NOT NULL,
  id uuid NOT NULL,
  claim_id uuid NOT NULL,
  event_sequence integer NOT NULL CHECK (event_sequence > 0),
  employee_principal_id text NOT NULL CHECK (length(btrim(employee_principal_id)) > 0),
  actor_principal_id text NOT NULL CHECK (length(btrim(actor_principal_id)) > 0),
  event_type text NOT NULL CHECK (event_type IN ('submitted', 'returned')),
  review_status text NOT NULL CHECK (review_status IN ('pending_review', 'returned')),
  amount numeric NOT NULL CHECK (amount > 0),
  transaction_date date NOT NULL,
  currency text NOT NULL CHECK (length(btrim(currency)) > 0 AND currency !~ '[[:cntrl:]]'),
  purpose text NOT NULL CHECK (length(btrim(purpose)) > 0 AND purpose !~ '[[:cntrl:]]'),
  receipt_reference text CHECK (receipt_reference IS NULL OR (length(btrim(receipt_reference)) > 0 AND receipt_reference !~ '[[:cntrl:]]')),
  missing_receipt_explanation text CHECK (missing_receipt_explanation IS NULL OR (length(btrim(missing_receipt_explanation)) > 0 AND missing_receipt_explanation !~ '[[:cntrl:]]')),
  possible_duplicate boolean NOT NULL,
  return_reason text CHECK (return_reason IS NULL OR (length(btrim(return_reason)) > 0 AND return_reason !~ '[[:cntrl:]]')),
  recorded_at timestamptz NOT NULL,
  PRIMARY KEY (organization_id, id),
  UNIQUE (organization_id, claim_id, event_sequence),
  FOREIGN KEY (organization_id, claim_id)
    REFERENCES finance.expense_claims (organization_id, id) ON DELETE CASCADE,
  CHECK (
    (event_type = 'submitted' AND review_status = 'pending_review' AND return_reason IS NULL)
    OR (event_type = 'returned' AND review_status = 'returned' AND return_reason IS NOT NULL)
  )
);

ALTER TABLE finance.expense_claim_history OWNER TO wyatt_owner;
ALTER TABLE finance.expense_claim_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE finance.expense_claim_history FORCE ROW LEVEL SECURITY;

CREATE POLICY finance_expense_claim_history_tenant_scope ON finance.expense_claim_history
  USING (organization_id = NULLIF(current_setting('app.organization_id', true), '')::uuid)
  WITH CHECK (organization_id = NULLIF(current_setting('app.organization_id', true), '')::uuid);

GRANT SELECT, INSERT ON finance.expense_claim_history TO wyatt_app;

CREATE INDEX finance_expense_claim_history_claim_idx
  ON finance.expense_claim_history (organization_id, claim_id, event_sequence);

INSERT INTO finance.expense_claim_history (
  organization_id, id, claim_id, event_sequence, employee_principal_id, actor_principal_id,
  event_type, review_status, amount, transaction_date, currency, purpose, receipt_reference,
  missing_receipt_explanation, possible_duplicate, return_reason, recorded_at
)
SELECT organization_id, id, id, 1, employee_principal_id, employee_principal_id,
  'submitted', 'pending_review', amount, transaction_date, currency, purpose, receipt_reference,
  missing_receipt_explanation, possible_duplicate, NULL, submitted_at
FROM finance.expense_claims;
