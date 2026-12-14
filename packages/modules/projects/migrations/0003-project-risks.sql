CREATE TABLE projects.project_risks (
  organization_id uuid NOT NULL,
  id uuid NOT NULL,
  plan_id uuid NOT NULL,
  details jsonb NOT NULL CHECK (jsonb_typeof(details) = 'object'),
  recorded_at timestamptz NOT NULL,
  escalated_at timestamptz,
  PRIMARY KEY (organization_id, id),
  FOREIGN KEY (organization_id, plan_id)
    REFERENCES projects.project_plans (organization_id, id) ON DELETE CASCADE,
  CHECK (escalated_at IS NULL OR escalated_at >= recorded_at)
);

ALTER TABLE projects.project_risks ENABLE ROW LEVEL SECURITY;
ALTER TABLE projects.project_risks FORCE ROW LEVEL SECURITY;
CREATE POLICY project_risks_scope ON projects.project_risks
  USING (organization_id = nullif(current_setting('app.organization_id', true), '')::uuid);

GRANT SELECT, INSERT ON projects.project_risks TO wyatt_app;
GRANT UPDATE (escalated_at) ON projects.project_risks TO wyatt_app;
