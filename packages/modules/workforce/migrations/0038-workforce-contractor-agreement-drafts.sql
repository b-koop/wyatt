CREATE TABLE workforce.contractor_agreement_drafts (
  organization_id uuid NOT NULL,
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  contractor_profile_id uuid NOT NULL,
  engaging_party text NOT NULL CHECK (char_length(btrim(engaging_party)) BETWEEN 1 AND 200),
  contractor_party text NOT NULL CHECK (char_length(btrim(contractor_party)) BETWEEN 1 AND 200),
  scope text NOT NULL CHECK (char_length(btrim(scope)) BETWEEN 1 AND 4000),
  amount_minor bigint NOT NULL CHECK (amount_minor BETWEEN 0 AND 9007199254740991),
  currency text NOT NULL CHECK (currency ~ '^[A-Z]{3}$'),
  payment_basis text NOT NULL CHECK (char_length(btrim(payment_basis)) BETWEEN 1 AND 1000),
  recorded_at timestamptz NOT NULL,
  recorded_by text NOT NULL,
  PRIMARY KEY (organization_id, id),
  FOREIGN KEY (organization_id, contractor_profile_id)
    REFERENCES workforce.contractor_profiles (organization_id, id)
);

ALTER TABLE workforce.contractor_agreement_drafts OWNER TO wyatt_owner;
ALTER TABLE workforce.contractor_agreement_drafts ENABLE ROW LEVEL SECURITY;
ALTER TABLE workforce.contractor_agreement_drafts FORCE ROW LEVEL SECURITY;
CREATE POLICY organization_isolation ON workforce.contractor_agreement_drafts
  USING (organization_id = nullif(current_setting('app.organization_id', true), '')::uuid)
  WITH CHECK (organization_id = nullif(current_setting('app.organization_id', true), '')::uuid);

GRANT SELECT, INSERT ON workforce.contractor_agreement_drafts TO wyatt_app;
