CREATE TABLE projects.project_task_forecast_history (
  organization_id uuid NOT NULL,
  task_id uuid NOT NULL,
  revision integer NOT NULL CHECK (revision > 0),
  forecast_completion_date date NOT NULL,
  reported_by text NOT NULL,
  reported_at timestamptz NOT NULL,
  recorded_by text,
  recorded_at timestamptz,
  PRIMARY KEY (organization_id, task_id, revision),
  FOREIGN KEY (organization_id, task_id)
    REFERENCES projects.project_tasks (organization_id, id) ON DELETE CASCADE,
  CHECK ((recorded_by IS NULL) = (recorded_at IS NULL))
);

ALTER TABLE projects.project_task_forecast_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE projects.project_task_forecast_history FORCE ROW LEVEL SECURITY;
CREATE POLICY project_task_forecast_history_scope ON projects.project_task_forecast_history
  USING (organization_id = nullif(current_setting('app.organization_id', true), '')::uuid)
  WITH CHECK (organization_id = nullif(current_setting('app.organization_id', true), '')::uuid);

GRANT SELECT, INSERT ON projects.project_task_forecast_history TO wyatt_app;
