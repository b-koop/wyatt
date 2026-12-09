CREATE TABLE recruiting.candidate_application_withdrawals (
  organization_id uuid NOT NULL,
  id uuid NOT NULL,
  application_id uuid NOT NULL,
  candidate_principal_id uuid NOT NULL,
  withdrawn_at timestamptz NOT NULL,
  PRIMARY KEY (organization_id, id),
  UNIQUE (organization_id, application_id),
  FOREIGN KEY (organization_id, application_id)
    REFERENCES recruiting.candidate_applications (organization_id, id) ON DELETE CASCADE
);

ALTER TABLE recruiting.candidate_application_withdrawals ENABLE ROW LEVEL SECURITY;
ALTER TABLE recruiting.candidate_application_withdrawals FORCE ROW LEVEL SECURITY;
CREATE POLICY recruiting_candidate_application_withdrawals_tenant_scope
  ON recruiting.candidate_application_withdrawals
  USING (organization_id = NULLIF(current_setting('app.organization_id', true), '')::uuid)
  WITH CHECK (organization_id = NULLIF(current_setting('app.organization_id', true), '')::uuid);
GRANT SELECT, INSERT ON recruiting.candidate_application_withdrawals TO wyatt_app;
