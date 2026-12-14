CREATE TABLE workforce.turnover_definition_disputes (
  organization_id uuid NOT NULL,
  id uuid NOT NULL,
  period_start date NOT NULL,
  period_end date NOT NULL CHECK (period_end >= period_start),
  selected_definition text NOT NULL,
  alternate_definition text NOT NULL CHECK (alternate_definition <> selected_definition),
  owner_principal_id text NOT NULL,
  prepared_by text NOT NULL,
  prepared_at timestamptz NOT NULL,
  PRIMARY KEY (organization_id, id)
);
ALTER TABLE workforce.turnover_definition_disputes ENABLE ROW LEVEL SECURITY;
ALTER TABLE workforce.turnover_definition_disputes FORCE ROW LEVEL SECURITY;
CREATE POLICY turnover_definition_disputes_scope ON workforce.turnover_definition_disputes
  USING (organization_id = nullif(current_setting('app.organization_id', true), '')::uuid);
GRANT SELECT, INSERT ON workforce.turnover_definition_disputes TO wyatt_app;
