CREATE TABLE finance.delivery_completions (
  organization_id uuid NOT NULL,
  id uuid NOT NULL,
  order_reference text NOT NULL,
  terms text NOT NULL,
  evidence_reference text NOT NULL,
  recorded_at timestamptz NOT NULL,
  recorded_by text NOT NULL,
  PRIMARY KEY (organization_id, id)
);

CREATE TABLE finance.delivery_billing_handoffs (
  organization_id uuid NOT NULL,
  completion_id uuid NOT NULL,
  submitted_at timestamptz NOT NULL,
  submitted_by text NOT NULL,
  PRIMARY KEY (organization_id, completion_id),
  FOREIGN KEY (organization_id, completion_id)
    REFERENCES finance.delivery_completions (organization_id, id)
);

ALTER TABLE finance.delivery_completions ENABLE ROW LEVEL SECURITY;
ALTER TABLE finance.delivery_completions FORCE ROW LEVEL SECURITY;
CREATE POLICY delivery_completions_scope ON finance.delivery_completions
  USING (organization_id = nullif(current_setting('app.organization_id', true), '')::uuid);

ALTER TABLE finance.delivery_billing_handoffs ENABLE ROW LEVEL SECURITY;
ALTER TABLE finance.delivery_billing_handoffs FORCE ROW LEVEL SECURITY;
CREATE POLICY delivery_billing_handoffs_scope ON finance.delivery_billing_handoffs
  USING (organization_id = nullif(current_setting('app.organization_id', true), '')::uuid);

GRANT SELECT, INSERT ON finance.delivery_completions, finance.delivery_billing_handoffs TO wyatt_app;
