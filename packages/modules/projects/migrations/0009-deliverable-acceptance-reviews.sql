CREATE TABLE projects.deliverable_acceptance_reviews (
  organization_id uuid NOT NULL,
  plan_id uuid NOT NULL,
  deliverable_index bigint NOT NULL CHECK (deliverable_index >= 0),
  decision text NOT NULL CHECK (decision = 'incomplete'),
  unmet_criterion text NOT NULL CHECK (length(unmet_criterion) > 0),
  actor_principal_id text NOT NULL,
  decided_at timestamptz NOT NULL,
  PRIMARY KEY (organization_id, plan_id, deliverable_index),
  FOREIGN KEY (organization_id, plan_id)
    REFERENCES projects.project_plans (organization_id, id) ON DELETE CASCADE
);

ALTER TABLE projects.deliverable_acceptance_reviews ENABLE ROW LEVEL SECURITY;
ALTER TABLE projects.deliverable_acceptance_reviews FORCE ROW LEVEL SECURITY;
CREATE POLICY deliverable_acceptance_reviews_scope ON projects.deliverable_acceptance_reviews
  USING (organization_id = nullif(current_setting('app.organization_id', true), '')::uuid)
  WITH CHECK (organization_id = nullif(current_setting('app.organization_id', true), '')::uuid);

GRANT SELECT, INSERT ON projects.deliverable_acceptance_reviews TO wyatt_app;
