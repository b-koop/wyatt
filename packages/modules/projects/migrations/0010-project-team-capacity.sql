CREATE TABLE projects.project_tasks (
  organization_id uuid NOT NULL REFERENCES organization.workspaces(organization_id) ON DELETE CASCADE,
  id uuid NOT NULL,
  plan_id uuid NOT NULL,
  title text NOT NULL,
  owner_role text NOT NULL,
  estimated_effort_hours integer NOT NULL CHECK (estimated_effort_hours > 0),
  start_date date NOT NULL,
  end_date date NOT NULL,
  assigned_member_principal_id text,
  assigned_at timestamptz,
  PRIMARY KEY (organization_id, id),
  FOREIGN KEY (organization_id, plan_id)
    REFERENCES projects.project_plans (organization_id, id) ON DELETE CASCADE,
  CHECK (start_date <= end_date),
  CHECK ((assigned_member_principal_id IS NULL) = (assigned_at IS NULL))
);

CREATE TABLE projects.project_member_capacity (
  organization_id uuid NOT NULL REFERENCES organization.workspaces(organization_id) ON DELETE CASCADE,
  plan_id uuid NOT NULL,
  member_principal_id text NOT NULL,
  owner_role text NOT NULL,
  start_date date NOT NULL,
  end_date date NOT NULL,
  capacity_hours integer NOT NULL CHECK (capacity_hours > 0),
  PRIMARY KEY (organization_id, plan_id, member_principal_id, owner_role, start_date, end_date),
  FOREIGN KEY (organization_id, plan_id)
    REFERENCES projects.project_plans (organization_id, id) ON DELETE CASCADE,
  CHECK (start_date <= end_date)
);

ALTER TABLE projects.project_tasks ENABLE ROW LEVEL SECURITY;
ALTER TABLE projects.project_tasks FORCE ROW LEVEL SECURITY;
CREATE POLICY project_tasks_scope ON projects.project_tasks
  USING (organization_id = nullif(current_setting('app.organization_id', true), '')::uuid)
  WITH CHECK (organization_id = nullif(current_setting('app.organization_id', true), '')::uuid);

ALTER TABLE projects.project_member_capacity ENABLE ROW LEVEL SECURITY;
ALTER TABLE projects.project_member_capacity FORCE ROW LEVEL SECURITY;
CREATE POLICY project_member_capacity_scope ON projects.project_member_capacity
  USING (organization_id = nullif(current_setting('app.organization_id', true), '')::uuid)
  WITH CHECK (organization_id = nullif(current_setting('app.organization_id', true), '')::uuid);

GRANT USAGE ON SCHEMA projects TO wyatt_app;
GRANT SELECT, INSERT ON projects.project_tasks, projects.project_member_capacity TO wyatt_app;
GRANT UPDATE (assigned_member_principal_id, assigned_at) ON projects.project_tasks TO wyatt_app;
