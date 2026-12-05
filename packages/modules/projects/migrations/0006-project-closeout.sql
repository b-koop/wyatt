CREATE TABLE projects.deliverable_acceptances (
  organization_id uuid NOT NULL,
  plan_id uuid NOT NULL,
  deliverable_index bigint NOT NULL CHECK (deliverable_index >= 0),
  accepted_by text NOT NULL,
  accepted_at timestamptz NOT NULL,
  evidence text NOT NULL CHECK (length(evidence) > 0),
  PRIMARY KEY (organization_id, plan_id, deliverable_index),
  FOREIGN KEY (organization_id, plan_id)
    REFERENCES projects.project_plans (organization_id, id) ON DELETE CASCADE
);

CREATE TABLE projects.project_closeouts (
  organization_id uuid NOT NULL,
  plan_id uuid NOT NULL,
  summary jsonb NOT NULL CHECK (jsonb_typeof(summary) = 'object'),
  closed_at timestamptz NOT NULL,
  PRIMARY KEY (organization_id, plan_id),
  FOREIGN KEY (organization_id, plan_id)
    REFERENCES projects.project_plans (organization_id, id) ON DELETE CASCADE
);

ALTER TABLE projects.deliverable_acceptances ENABLE ROW LEVEL SECURITY;
ALTER TABLE projects.deliverable_acceptances FORCE ROW LEVEL SECURITY;
CREATE POLICY deliverable_acceptances_scope ON projects.deliverable_acceptances
  USING (organization_id = nullif(current_setting('app.organization_id', true), '')::uuid);

ALTER TABLE projects.project_closeouts ENABLE ROW LEVEL SECURITY;
ALTER TABLE projects.project_closeouts FORCE ROW LEVEL SECURITY;
CREATE POLICY project_closeouts_scope ON projects.project_closeouts
  USING (organization_id = nullif(current_setting('app.organization_id', true), '')::uuid);

GRANT SELECT, INSERT ON projects.deliverable_acceptances, projects.project_closeouts TO wyatt_app;
