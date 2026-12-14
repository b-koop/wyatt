CREATE TABLE workforce.worker_mobility_arrangements (
  organization_id uuid NOT NULL,
  worker_principal_id text NOT NULL,
  engagement_model text NOT NULL CHECK (engagement_model IN ('employee', 'contractor')),
  entity_reference text NOT NULL,
  origin_country text NOT NULL CHECK (origin_country ~ '^[A-Z]{2}$'),
  intake_owner_principal_id text NOT NULL,
  recorded_at timestamptz NOT NULL,
  PRIMARY KEY (organization_id, worker_principal_id)
);

ALTER TABLE workforce.worker_mobility_arrangements OWNER TO wyatt_owner;
ALTER TABLE workforce.worker_mobility_arrangements ENABLE ROW LEVEL SECURITY;
ALTER TABLE workforce.worker_mobility_arrangements FORCE ROW LEVEL SECURITY;
CREATE POLICY organization_isolation ON workforce.worker_mobility_arrangements
  USING (organization_id = nullif(current_setting('app.organization_id', true), '')::uuid)
  WITH CHECK (organization_id = nullif(current_setting('app.organization_id', true), '')::uuid);
GRANT SELECT, INSERT ON workforce.worker_mobility_arrangements TO wyatt_app;

ALTER TABLE workforce.cross_border_work_proposals ADD COLUMN worker_principal_id text;
ALTER TABLE workforce.cross_border_work_proposals ADD CONSTRAINT mobility_proposal_arrangement
  FOREIGN KEY (organization_id, worker_principal_id)
  REFERENCES workforce.worker_mobility_arrangements (organization_id, worker_principal_id);
