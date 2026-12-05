CREATE TABLE projects.budget_exceptions (
  organization_id uuid NOT NULL,
  id uuid NOT NULL,
  plan_id uuid NOT NULL,
  details jsonb NOT NULL CHECK (jsonb_typeof(details) = 'object'),
  requested_at timestamptz NOT NULL,
  PRIMARY KEY (organization_id, id),
  FOREIGN KEY (organization_id, plan_id)
    REFERENCES projects.project_plans (organization_id, id) ON DELETE CASCADE
);

ALTER TABLE projects.budget_exceptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE projects.budget_exceptions FORCE ROW LEVEL SECURITY;
CREATE POLICY budget_exceptions_scope ON projects.budget_exceptions
  USING (organization_id = nullif(current_setting('app.organization_id', true), '')::uuid);

GRANT SELECT, INSERT ON projects.budget_exceptions TO wyatt_app;
