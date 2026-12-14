ALTER TABLE projects.project_tasks ADD COLUMN milestone_index integer CHECK (milestone_index >= 0);

CREATE TABLE projects.project_task_forecasts (
  organization_id uuid NOT NULL,
  task_id uuid NOT NULL,
  forecast_completion_date date NOT NULL,
  reported_by text NOT NULL,
  reported_at timestamptz NOT NULL,
  recorded_by text,
  recorded_at timestamptz,
  PRIMARY KEY (organization_id, task_id),
  FOREIGN KEY (organization_id, task_id)
    REFERENCES projects.project_tasks (organization_id, id) ON DELETE CASCADE,
  CHECK ((recorded_by IS NULL) = (recorded_at IS NULL))
);

ALTER TABLE projects.project_task_forecasts ENABLE ROW LEVEL SECURITY;
ALTER TABLE projects.project_task_forecasts FORCE ROW LEVEL SECURITY;
CREATE POLICY project_task_forecasts_scope ON projects.project_task_forecasts
  USING (organization_id = nullif(current_setting('app.organization_id', true), '')::uuid)
  WITH CHECK (organization_id = nullif(current_setting('app.organization_id', true), '')::uuid);

GRANT SELECT, INSERT, UPDATE ON projects.project_task_forecasts TO wyatt_app;
