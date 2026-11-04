CREATE TABLE onboarding.contractor_onboardings (
  organization_id uuid NOT NULL REFERENCES organization.workspaces(organization_id) ON DELETE CASCADE,
  contractor_principal_id text NOT NULL CHECK (length(btrim(contractor_principal_id)) > 0),
  work_state text NOT NULL CHECK (length(btrim(work_state)) > 0),
  start_date date NOT NULL,
  status text NOT NULL CHECK (status = 'pending'),
  PRIMARY KEY (organization_id, contractor_principal_id)
);


ALTER TABLE onboarding.contractor_onboardings OWNER TO wyatt_owner;
ALTER TABLE onboarding.contractor_onboardings ENABLE ROW LEVEL SECURITY;
ALTER TABLE onboarding.contractor_onboardings FORCE ROW LEVEL SECURITY;

CREATE POLICY onboarding_contractor_onboardings_tenant_scope ON onboarding.contractor_onboardings
  USING (organization_id = NULLIF(current_setting('app.organization_id', true), '')::uuid)
  WITH CHECK (organization_id = NULLIF(current_setting('app.organization_id', true), '')::uuid);

GRANT USAGE ON SCHEMA onboarding TO wyatt_app;
GRANT SELECT, INSERT ON onboarding.contractor_onboardings TO wyatt_app;
