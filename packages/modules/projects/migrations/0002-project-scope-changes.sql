CREATE TABLE projects.project_scope_changes (
  organization_id uuid NOT NULL,
  id uuid NOT NULL,
  plan_id uuid NOT NULL,
  deliverable text NOT NULL CHECK (length(deliverable) > 0),
  impacts jsonb NOT NULL CHECK (jsonb_typeof(impacts) = 'object'),
  submitted_by text NOT NULL,
  submitted_at timestamptz NOT NULL,
  PRIMARY KEY (organization_id, id),
  FOREIGN KEY (organization_id, plan_id)
    REFERENCES projects.project_plans (organization_id, id) ON DELETE CASCADE
);

ALTER TABLE projects.project_scope_changes ENABLE ROW LEVEL SECURITY;
ALTER TABLE projects.project_scope_changes FORCE ROW LEVEL SECURITY;
CREATE POLICY project_scope_changes_scope ON projects.project_scope_changes
  USING (organization_id = nullif(current_setting('app.organization_id', true), '')::uuid);

GRANT SELECT, INSERT ON projects.project_scope_changes TO wyatt_app;
