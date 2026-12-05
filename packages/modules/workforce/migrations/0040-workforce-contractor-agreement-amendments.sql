CREATE TABLE workforce.contractor_agreement_amendments (
  organization_id uuid NOT NULL,
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  draft_id uuid NOT NULL,
  proposed_scope text CHECK (char_length(btrim(proposed_scope)) BETWEEN 1 AND 4000),
  proposed_amount_minor bigint CHECK (proposed_amount_minor BETWEEN 0 AND 9007199254740991),
  proposed_currency text CHECK (proposed_currency ~ '^[A-Z]{3}$'),
  proposed_payment_basis text CHECK (char_length(btrim(proposed_payment_basis)) BETWEEN 1 AND 1000),
  proposed_at timestamptz NOT NULL,
  proposed_by text NOT NULL,
  PRIMARY KEY (organization_id, id),
  CHECK (num_nonnulls(proposed_amount_minor, proposed_currency, proposed_payment_basis) IN (0, 3)),
  CHECK (proposed_scope IS NOT NULL OR proposed_amount_minor IS NOT NULL),
  FOREIGN KEY (organization_id, draft_id)
    REFERENCES workforce.contractor_agreement_publications (organization_id, draft_id)
);

ALTER TABLE workforce.contractor_agreement_amendments OWNER TO wyatt_owner;
ALTER TABLE workforce.contractor_agreement_amendments ENABLE ROW LEVEL SECURITY;
ALTER TABLE workforce.contractor_agreement_amendments FORCE ROW LEVEL SECURITY;
CREATE POLICY organization_isolation ON workforce.contractor_agreement_amendments
  USING (organization_id = nullif(current_setting('app.organization_id', true), '')::uuid)
  WITH CHECK (organization_id = nullif(current_setting('app.organization_id', true), '')::uuid);

GRANT SELECT, INSERT ON workforce.contractor_agreement_amendments TO wyatt_app;
