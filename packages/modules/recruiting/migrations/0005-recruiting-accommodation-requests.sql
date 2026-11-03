CREATE TABLE recruiting.accommodation_requests (
  organization_id uuid NOT NULL REFERENCES organization.workspaces(organization_id) ON DELETE CASCADE,
  id uuid NOT NULL,
  vacancy_id uuid NOT NULL,
  application_id uuid NOT NULL,
  coordinator_principal_id uuid NOT NULL,
  requested_adjustment text NOT NULL CHECK (length(btrim(requested_adjustment)) > 0),
  selection_logistics text NOT NULL CHECK (length(btrim(selection_logistics)) > 0),
  received_at timestamptz NOT NULL,
  PRIMARY KEY (organization_id, id),
  FOREIGN KEY (organization_id, vacancy_id)
    REFERENCES recruiting.vacancies (organization_id, id) ON DELETE CASCADE
);

CREATE INDEX recruiting_accommodation_requests_application_idx
  ON recruiting.accommodation_requests (organization_id, application_id);

ALTER TABLE recruiting.accommodation_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE recruiting.accommodation_requests FORCE ROW LEVEL SECURITY;

CREATE POLICY recruiting_accommodation_requests_tenant_scope ON recruiting.accommodation_requests
  USING (organization_id = NULLIF(current_setting('app.organization_id', true), '')::uuid)
  WITH CHECK (organization_id = NULLIF(current_setting('app.organization_id', true), '')::uuid);

GRANT SELECT, INSERT ON recruiting.accommodation_requests TO wyatt_app;
