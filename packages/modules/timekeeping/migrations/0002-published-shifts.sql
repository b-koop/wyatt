CREATE TABLE timekeeping.published_shifts (
  organization_id uuid NOT NULL REFERENCES organization.workspaces(organization_id) ON DELETE CASCADE,
  id uuid NOT NULL,
  employee_principal_id text NOT NULL CHECK (length(btrim(employee_principal_id)) > 0),
  label text NOT NULL CHECK (length(btrim(label)) > 0),
  starts_at_local_time text NOT NULL CHECK (starts_at_local_time ~ '^([01][0-9]|2[0-3]):[0-5][0-9]$'),
  ends_at_local_time text NOT NULL CHECK (ends_at_local_time ~ '^([01][0-9]|2[0-3]):[0-5][0-9]$'),
  effective_from date NOT NULL,
  effective_through date NOT NULL,
  status text NOT NULL CHECK (status = 'published'),
  PRIMARY KEY (organization_id, id),
  CHECK (effective_through >= effective_from)
);

CREATE INDEX published_shifts_employee_effective_dates
  ON timekeeping.published_shifts (organization_id, employee_principal_id, effective_from, effective_through);

ALTER TABLE timekeeping.published_shifts ENABLE ROW LEVEL SECURITY;
ALTER TABLE timekeeping.published_shifts FORCE ROW LEVEL SECURITY;

CREATE POLICY timekeeping_published_shifts_tenant_scope ON timekeeping.published_shifts
  USING (organization_id = NULLIF(current_setting('app.organization_id', true), '')::uuid)
  WITH CHECK (organization_id = NULLIF(current_setting('app.organization_id', true), '')::uuid);

GRANT SELECT ON timekeeping.published_shifts TO wyatt_app;
