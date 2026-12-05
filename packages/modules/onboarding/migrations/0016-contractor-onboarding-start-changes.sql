CREATE TABLE onboarding.contractor_onboarding_start_changes (
  organization_id uuid NOT NULL,
  onboarding_id uuid NOT NULL,
  agreed_start date NOT NULL,
  instructions_required boolean NOT NULL,
  amendment_required boolean NOT NULL,
  agreed_at timestamptz NOT NULL,
  recorded_by text NOT NULL,
  reported_at timestamptz,
  PRIMARY KEY (organization_id, onboarding_id, agreed_start),
  FOREIGN KEY (organization_id, onboarding_id) REFERENCES onboarding.contractor_onboardings (organization_id, id) ON DELETE CASCADE,
  CHECK (reported_at >= agreed_at)
);
ALTER TABLE onboarding.contractor_onboarding_start_changes ENABLE ROW LEVEL SECURITY;
ALTER TABLE onboarding.contractor_onboarding_start_changes FORCE ROW LEVEL SECURITY;
CREATE POLICY contractor_onboarding_start_changes_scope ON onboarding.contractor_onboarding_start_changes
  USING (organization_id = nullif(current_setting('app.organization_id', true), '')::uuid);
GRANT SELECT, INSERT ON onboarding.contractor_onboarding_start_changes TO wyatt_app;
GRANT UPDATE (reported_at) ON onboarding.contractor_onboarding_start_changes TO wyatt_app;
