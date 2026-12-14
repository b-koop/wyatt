CREATE TABLE finance.posted_accounting_entries (
  organization_id uuid NOT NULL REFERENCES organization.workspaces(organization_id) ON DELETE CASCADE,
  id uuid NOT NULL,
  ledger_reference text NOT NULL CHECK (length(btrim(ledger_reference)) > 0),
  amount_minor bigint NOT NULL CHECK (amount_minor BETWEEN 1 AND 9007199254740991),
  currency text NOT NULL CHECK (currency ~ '^[A-Z]{3}$'),
  approval_reference text NOT NULL CHECK (length(btrim(approval_reference)) > 0),
  recorded_by text NOT NULL,
  recorded_at timestamptz NOT NULL,
  PRIMARY KEY (organization_id, id),
  UNIQUE (organization_id, ledger_reference)
);

CREATE TABLE finance.accounting_entry_corrections (
  organization_id uuid NOT NULL,
  entry_id uuid NOT NULL,
  corrected_amount_minor bigint NOT NULL CHECK (corrected_amount_minor BETWEEN 1 AND 9007199254740991),
  reason text NOT NULL CHECK (length(btrim(reason)) > 0),
  policy_reference text NOT NULL CHECK (length(btrim(policy_reference)) > 0),
  approval_reference text NOT NULL CHECK (length(btrim(approval_reference)) > 0),
  recorded_by text NOT NULL,
  recorded_at timestamptz NOT NULL,
  PRIMARY KEY (organization_id, entry_id),
  FOREIGN KEY (organization_id, entry_id)
    REFERENCES finance.posted_accounting_entries(organization_id, id) ON DELETE CASCADE
);

ALTER TABLE finance.posted_accounting_entries ENABLE ROW LEVEL SECURITY;
ALTER TABLE finance.posted_accounting_entries FORCE ROW LEVEL SECURITY;
CREATE POLICY finance_posted_accounting_entry_scope ON finance.posted_accounting_entries
  USING (organization_id = NULLIF(current_setting('app.organization_id', true), '')::uuid)
  WITH CHECK (organization_id = NULLIF(current_setting('app.organization_id', true), '')::uuid);

ALTER TABLE finance.accounting_entry_corrections ENABLE ROW LEVEL SECURITY;
ALTER TABLE finance.accounting_entry_corrections FORCE ROW LEVEL SECURITY;
CREATE POLICY finance_accounting_correction_scope ON finance.accounting_entry_corrections
  USING (organization_id = NULLIF(current_setting('app.organization_id', true), '')::uuid)
  WITH CHECK (organization_id = NULLIF(current_setting('app.organization_id', true), '')::uuid);

GRANT SELECT, INSERT ON finance.posted_accounting_entries, finance.accounting_entry_corrections TO wyatt_app;
