CREATE TABLE onboarding.employee_evidence (
  organization_id uuid NOT NULL,
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  employee_principal_id text NOT NULL,
  requirement text NOT NULL,
  requested_at timestamptz NOT NULL,
  reviewer_principal_id text NOT NULL,
  document_reference uuid,
  submitted_at timestamptz,
  outcome text CHECK (outcome IN ('complete', 'needs_correction')),
  reason text,
  reviewed_at timestamptz,
  PRIMARY KEY (organization_id, id),
  FOREIGN KEY (organization_id, employee_principal_id)
    REFERENCES onboarding.employee_onboarding_plans (organization_id, employee_principal_id) ON DELETE CASCADE,
  CHECK ((document_reference IS NULL) = (submitted_at IS NULL) AND submitted_at >= requested_at),
  CHECK ((outcome IS NULL) = (reviewed_at IS NULL) AND (reviewed_at IS NULL OR submitted_at IS NOT NULL AND reviewed_at >= submitted_at)),
  CHECK (outcome <> 'needs_correction' OR reason IS NOT NULL)
);
ALTER TABLE onboarding.employee_evidence ENABLE ROW LEVEL SECURITY;
ALTER TABLE onboarding.employee_evidence FORCE ROW LEVEL SECURITY;
CREATE POLICY employee_evidence_scope ON onboarding.employee_evidence
  USING (organization_id = nullif(current_setting('app.organization_id', true), '')::uuid);
GRANT SELECT, INSERT ON onboarding.employee_evidence TO wyatt_app;
GRANT UPDATE (document_reference, submitted_at, outcome, reason, reviewed_at) ON onboarding.employee_evidence TO wyatt_app;
