CREATE SCHEMA IF NOT EXISTS projects;

CREATE TABLE projects.project_plans (
  organization_id uuid NOT NULL REFERENCES organization.workspaces(organization_id) ON DELETE CASCADE,
  id uuid NOT NULL,
  proposal jsonb NOT NULL CHECK (jsonb_typeof(proposal) = 'object'),
  submitted_by text NOT NULL,
  submitted_at timestamptz NOT NULL,
  PRIMARY KEY (organization_id, id)
);

CREATE TABLE projects.project_plan_decisions (
  organization_id uuid NOT NULL,
  plan_id uuid NOT NULL,
  outcome text NOT NULL CHECK (outcome IN ('approved', 'rejected')),
  reasons jsonb NOT NULL CHECK (jsonb_typeof(reasons) = 'array'),
  recorded_at timestamptz NOT NULL,
  PRIMARY KEY (organization_id, plan_id),
  FOREIGN KEY (organization_id, plan_id)
    REFERENCES projects.project_plans (organization_id, id) ON DELETE CASCADE
);

ALTER TABLE projects.project_plans ENABLE ROW LEVEL SECURITY;
ALTER TABLE projects.project_plans FORCE ROW LEVEL SECURITY;
CREATE POLICY project_plans_scope ON projects.project_plans
  USING (organization_id = nullif(current_setting('app.organization_id', true), '')::uuid);

ALTER TABLE projects.project_plan_decisions ENABLE ROW LEVEL SECURITY;
ALTER TABLE projects.project_plan_decisions FORCE ROW LEVEL SECURITY;
CREATE POLICY project_plan_decisions_scope ON projects.project_plan_decisions
  USING (organization_id = nullif(current_setting('app.organization_id', true), '')::uuid);

GRANT USAGE ON SCHEMA projects TO wyatt_app;
GRANT SELECT, INSERT ON projects.project_plans, projects.project_plan_decisions TO wyatt_app;
