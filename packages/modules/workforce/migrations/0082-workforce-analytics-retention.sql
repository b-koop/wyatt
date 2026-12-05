CREATE TABLE workforce.analytics_retention_rules (
  organization_id uuid NOT NULL,
  dataset_id uuid NOT NULL,
  purpose text NOT NULL,
  policy_reference text NOT NULL,
  owner_principal_id text NOT NULL,
  retention_ends_on date NOT NULL,
  registered_at timestamptz NOT NULL,
  PRIMARY KEY (organization_id, dataset_id)
);

CREATE TABLE workforce.analytics_retention_decisions (
  organization_id uuid NOT NULL,
  dataset_id uuid NOT NULL,
  review_on date NOT NULL,
  legal_basis text NOT NULL,
  safeguards text NOT NULL,
  outcome text NOT NULL,
  exception_reason text,
  next_review_on date,
  reviewed_by text NOT NULL,
  reviewed_at timestamptz NOT NULL,
  PRIMARY KEY (organization_id, dataset_id, review_on),
  FOREIGN KEY (organization_id, dataset_id)
    REFERENCES workforce.analytics_retention_rules (organization_id, dataset_id),
  CHECK (outcome IN ('retain_exception', 'refer_for_deletion')),
  CHECK ((outcome = 'retain_exception') = (exception_reason IS NOT NULL)),
  CHECK ((outcome = 'retain_exception') = (next_review_on IS NOT NULL)),
  CHECK (next_review_on > review_on)
);

ALTER TABLE workforce.analytics_retention_rules ENABLE ROW LEVEL SECURITY;
ALTER TABLE workforce.analytics_retention_rules FORCE ROW LEVEL SECURITY;
CREATE POLICY analytics_retention_rules_scope ON workforce.analytics_retention_rules
  USING (organization_id = nullif(current_setting('app.organization_id', true), '')::uuid);
GRANT SELECT, INSERT ON workforce.analytics_retention_rules TO wyatt_app;

ALTER TABLE workforce.analytics_retention_decisions ENABLE ROW LEVEL SECURITY;
ALTER TABLE workforce.analytics_retention_decisions FORCE ROW LEVEL SECURITY;
CREATE POLICY analytics_retention_decisions_scope ON workforce.analytics_retention_decisions
  USING (organization_id = nullif(current_setting('app.organization_id', true), '')::uuid);
GRANT SELECT, INSERT ON workforce.analytics_retention_decisions TO wyatt_app;
