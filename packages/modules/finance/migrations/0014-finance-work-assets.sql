CREATE TABLE finance.work_assets (
  organization_id uuid NOT NULL REFERENCES organization.workspaces(organization_id) ON DELETE CASCADE,
  id uuid NOT NULL,
  asset_reference text NOT NULL CHECK (length(btrim(asset_reference)) > 0 AND asset_reference !~ '[[:cntrl:]]'),
  description text NOT NULL CHECK (length(btrim(description)) > 0 AND description !~ '[[:cntrl:]]'),
  amount_minor bigint NOT NULL CHECK (amount_minor BETWEEN 1 AND 9007199254740991),
  currency text NOT NULL CHECK (currency ~ '^[A-Z]{3}$'),
  accounting_classification text NOT NULL CHECK (length(btrim(accounting_classification)) > 0 AND accounting_classification !~ '[[:cntrl:]]'),
  custodian_reference text NOT NULL CHECK (length(btrim(custodian_reference)) > 0 AND custodian_reference !~ '[[:cntrl:]]'),
  recorded_by text NOT NULL,
  recorded_at timestamptz NOT NULL,
  PRIMARY KEY (organization_id, id),
  UNIQUE (organization_id, asset_reference)
);

ALTER TABLE finance.work_assets ENABLE ROW LEVEL SECURITY;
ALTER TABLE finance.work_assets FORCE ROW LEVEL SECURITY;
CREATE POLICY finance_work_asset_scope ON finance.work_assets
  USING (organization_id = NULLIF(current_setting('app.organization_id', true), '')::uuid)
  WITH CHECK (organization_id = NULLIF(current_setting('app.organization_id', true), '')::uuid);

GRANT SELECT, INSERT ON finance.work_assets TO wyatt_app;
