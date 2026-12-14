CREATE TABLE talent.missed_objective_deadlines (
  organization_id uuid NOT NULL,
  objective_id uuid NOT NULL,
  deadline date NOT NULL,
  context_note text,
  changed_priorities text,
  recorded_by text NOT NULL,
  recorded_at timestamptz NOT NULL,
  PRIMARY KEY (organization_id, objective_id),
  FOREIGN KEY (organization_id, objective_id) REFERENCES talent.performance_objectives (organization_id, id) ON DELETE CASCADE
);

ALTER TABLE talent.missed_objective_deadlines ENABLE ROW LEVEL SECURITY;
ALTER TABLE talent.missed_objective_deadlines FORCE ROW LEVEL SECURITY;
CREATE POLICY talent_missed_objective_deadlines_tenant_scope ON talent.missed_objective_deadlines
  USING (organization_id = nullif(current_setting('app.organization_id', true), '')::uuid);
GRANT SELECT, INSERT ON talent.missed_objective_deadlines TO wyatt_app;
