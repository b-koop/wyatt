CREATE TABLE finance.reimbursement_payment_rejections (
  organization_id uuid NOT NULL,
  claim_id uuid NOT NULL,
  recorder_principal_id text NOT NULL CHECK (length(btrim(recorder_principal_id)) > 0),
  reason text NOT NULL CHECK (length(btrim(reason)) > 0 AND reason !~ '[[:cntrl:]]'),
  recorded_at timestamptz NOT NULL,
  PRIMARY KEY (organization_id, claim_id),
  FOREIGN KEY (organization_id, claim_id)
    REFERENCES finance.expense_claims(organization_id, id) ON DELETE CASCADE
);

ALTER TABLE finance.reimbursement_payment_rejections ENABLE ROW LEVEL SECURITY;
ALTER TABLE finance.reimbursement_payment_rejections FORCE ROW LEVEL SECURITY;
CREATE POLICY finance_reimbursement_payment_rejection_scope ON finance.reimbursement_payment_rejections
  USING (organization_id = NULLIF(current_setting('app.organization_id', true), '')::uuid)
  WITH CHECK (organization_id = NULLIF(current_setting('app.organization_id', true), '')::uuid);
GRANT SELECT, INSERT ON finance.reimbursement_payment_rejections TO wyatt_app;
