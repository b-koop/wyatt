CREATE TABLE workforce.worker_mobility_followups (
  organization_id uuid NOT NULL,
  proposal_id uuid NOT NULL,
  intake_owner_principal_id text NOT NULL,
  requested_at timestamptz NOT NULL,
  PRIMARY KEY (organization_id, proposal_id),
  FOREIGN KEY (organization_id, proposal_id) REFERENCES workforce.cross_border_work_proposals (organization_id, id)
);

ALTER TABLE workforce.worker_mobility_followups OWNER TO wyatt_owner;
ALTER TABLE workforce.worker_mobility_followups ENABLE ROW LEVEL SECURITY;
ALTER TABLE workforce.worker_mobility_followups FORCE ROW LEVEL SECURITY;
CREATE POLICY organization_isolation ON workforce.worker_mobility_followups
  USING (organization_id = nullif(current_setting('app.organization_id', true), '')::uuid)
  WITH CHECK (organization_id = nullif(current_setting('app.organization_id', true), '')::uuid);

GRANT SELECT, INSERT ON workforce.worker_mobility_followups TO wyatt_app;
