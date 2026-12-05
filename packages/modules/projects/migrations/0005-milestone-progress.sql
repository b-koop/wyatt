CREATE TABLE projects.milestone_progress (
  organization_id uuid NOT NULL,
  plan_id uuid NOT NULL,
  milestone_index bigint NOT NULL CHECK (milestone_index >= 0),
  recorded_at timestamptz NOT NULL,
  owner_principal_id uuid NOT NULL,
  forecast_date date NOT NULL,
  completed boolean NOT NULL,
  PRIMARY KEY (organization_id, plan_id, milestone_index, recorded_at),
  FOREIGN KEY (organization_id, plan_id)
    REFERENCES projects.project_plans (organization_id, id) ON DELETE CASCADE
);

ALTER TABLE projects.milestone_progress ENABLE ROW LEVEL SECURITY;
ALTER TABLE projects.milestone_progress FORCE ROW LEVEL SECURITY;
CREATE POLICY milestone_progress_scope ON projects.milestone_progress
  USING (organization_id = nullif(current_setting('app.organization_id', true), '')::uuid);

GRANT SELECT, INSERT ON projects.milestone_progress TO wyatt_app;
