CREATE TABLE recruiting.vacancies (
  organization_id uuid NOT NULL,
  id uuid NOT NULL,
  requisition_id uuid NOT NULL,
  essential_criteria jsonb NOT NULL CHECK (jsonb_typeof(essential_criteria) = 'array' AND jsonb_array_length(essential_criteria) > 0),
  application_steps jsonb NOT NULL CHECK (jsonb_typeof(application_steps) = 'array' AND jsonb_array_length(application_steps) > 0),
  application_route text NOT NULL CHECK (length(btrim(application_route)) > 0),
  access_needs_contact text NOT NULL CHECK (length(btrim(access_needs_contact)) > 0),
  published_at timestamptz NOT NULL,
  PRIMARY KEY (organization_id, id),
  UNIQUE (organization_id, requisition_id),
  FOREIGN KEY (organization_id, requisition_id)
    REFERENCES recruiting.requisitions (organization_id, id) ON DELETE CASCADE
);

ALTER TABLE recruiting.vacancies ENABLE ROW LEVEL SECURITY;
ALTER TABLE recruiting.vacancies FORCE ROW LEVEL SECURITY;

CREATE POLICY recruiting_vacancies_tenant_scope ON recruiting.vacancies
  USING (organization_id = NULLIF(current_setting('app.organization_id', true), '')::uuid)
  WITH CHECK (organization_id = NULLIF(current_setting('app.organization_id', true), '')::uuid);

GRANT SELECT, INSERT ON recruiting.vacancies TO wyatt_app;
