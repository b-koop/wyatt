CREATE TABLE recruiting.accommodation_assignments (
  organization_id uuid NOT NULL REFERENCES organization.workspaces(organization_id) ON DELETE CASCADE,
  application_id uuid NOT NULL,
  vacancy_id uuid NOT NULL,
  candidate_principal_id uuid NOT NULL,
  coordinator_principal_id uuid NOT NULL,
  assigned_by_principal_id uuid NOT NULL,
  assigned_at timestamptz NOT NULL,
  PRIMARY KEY (organization_id, application_id),
  UNIQUE (organization_id, application_id, vacancy_id, candidate_principal_id, coordinator_principal_id),
  FOREIGN KEY (organization_id, vacancy_id)
    REFERENCES recruiting.vacancies (organization_id, id) ON DELETE CASCADE
);

ALTER TABLE recruiting.accommodation_assignments ENABLE ROW LEVEL SECURITY;
ALTER TABLE recruiting.accommodation_assignments FORCE ROW LEVEL SECURITY;

CREATE POLICY recruiting_accommodation_assignments_tenant_scope ON recruiting.accommodation_assignments
  USING (organization_id = NULLIF(current_setting('app.organization_id', true), '')::uuid)
  WITH CHECK (organization_id = NULLIF(current_setting('app.organization_id', true), '')::uuid);

GRANT SELECT, INSERT ON recruiting.accommodation_assignments TO wyatt_app;

ALTER TABLE recruiting.accommodation_requests
  ADD COLUMN requester_principal_id uuid;

ALTER TABLE recruiting.accommodation_requests
  ADD CONSTRAINT recruiting_accommodation_requests_requester_required
  CHECK (requester_principal_id IS NOT NULL) NOT VALID;

ALTER TABLE recruiting.accommodation_requests
  ADD CONSTRAINT recruiting_accommodation_requests_assignment_fk
  FOREIGN KEY (organization_id, application_id, vacancy_id, requester_principal_id, coordinator_principal_id)
  REFERENCES recruiting.accommodation_assignments (
    organization_id, application_id, vacancy_id, candidate_principal_id, coordinator_principal_id
  ) NOT VALID;
