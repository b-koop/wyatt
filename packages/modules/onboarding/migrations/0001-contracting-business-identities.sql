CREATE SCHEMA IF NOT EXISTS onboarding;

CREATE TABLE onboarding.contracting_business_identities (
  organization_id uuid PRIMARY KEY REFERENCES organization.workspaces(organization_id) ON DELETE CASCADE,
  legal_name text NOT NULL CHECK (length(btrim(legal_name)) > 0),
  business_address text NOT NULL CHECK (length(btrim(business_address)) > 0),
  confirmed_by_principal_id text NOT NULL CHECK (length(btrim(confirmed_by_principal_id)) > 0),
  confirmed_at timestamptz NOT NULL
);

ALTER TABLE onboarding.contracting_business_identities ENABLE ROW LEVEL SECURITY;
ALTER TABLE onboarding.contracting_business_identities FORCE ROW LEVEL SECURITY;

CREATE POLICY onboarding_contracting_business_identities_tenant_scope ON onboarding.contracting_business_identities
  USING (organization_id = NULLIF(current_setting('app.organization_id', true), '')::uuid)
  WITH CHECK (organization_id = NULLIF(current_setting('app.organization_id', true), '')::uuid);

GRANT USAGE ON SCHEMA onboarding TO wyatt_app;
GRANT SELECT, INSERT ON onboarding.contracting_business_identities TO wyatt_app;
GRANT UPDATE (legal_name, business_address, confirmed_by_principal_id, confirmed_at)
  ON onboarding.contracting_business_identities TO wyatt_app;
