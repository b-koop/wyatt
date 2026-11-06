CREATE TABLE recruiting.assessment_decisions (
  organization_id uuid NOT NULL,
  id uuid NOT NULL,
  vacancy_id uuid NOT NULL,
  application_id uuid NOT NULL,
  outcome text NOT NULL CHECK (length(btrim(outcome)) > 0),
  criteria jsonb NOT NULL CHECK (jsonb_typeof(criteria) = 'array' AND jsonb_array_length(criteria) > 0),
  evidence jsonb NOT NULL CHECK (jsonb_typeof(evidence) = 'array' AND jsonb_array_length(evidence) > 0),
  required_reviewer_id text,
  recorded_at timestamptz NOT NULL,
  PRIMARY KEY (organization_id, id),
  FOREIGN KEY (organization_id, vacancy_id)
    REFERENCES recruiting.vacancies (organization_id, id) ON DELETE CASCADE
);

ALTER TABLE recruiting.assessment_decisions ENABLE ROW LEVEL SECURITY;
ALTER TABLE recruiting.assessment_decisions FORCE ROW LEVEL SECURITY;

CREATE POLICY recruiting_assessment_decisions_tenant_scope ON recruiting.assessment_decisions
  USING (organization_id = NULLIF(current_setting('app.organization_id', true), '')::uuid)
  WITH CHECK (organization_id = NULLIF(current_setting('app.organization_id', true), '')::uuid);

GRANT SELECT, INSERT ON recruiting.assessment_decisions TO wyatt_app;
