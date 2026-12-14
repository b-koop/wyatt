CREATE TABLE timekeeping.time_away_decisions (
  organization_id uuid NOT NULL,
  request_id uuid NOT NULL,
  decision text NOT NULL CHECK (decision IN ('approved', 'declined')),
  reason text CHECK (length(btrim(reason)) > 0 AND reason !~ '[[:cntrl:]]'),
  decided_by text NOT NULL,
  decided_at timestamptz NOT NULL,
  PRIMARY KEY (organization_id, request_id),
  FOREIGN KEY (organization_id, request_id)
    REFERENCES timekeeping.time_away_requests(organization_id, id) ON DELETE CASCADE
);

ALTER TABLE timekeeping.time_away_decisions ENABLE ROW LEVEL SECURITY;
ALTER TABLE timekeeping.time_away_decisions FORCE ROW LEVEL SECURITY;
CREATE POLICY timekeeping_time_away_decision_scope ON timekeeping.time_away_decisions
  USING (organization_id = NULLIF(current_setting('app.organization_id', true), '')::uuid)
  WITH CHECK (organization_id = NULLIF(current_setting('app.organization_id', true), '')::uuid);
GRANT SELECT, INSERT ON timekeeping.time_away_decisions TO wyatt_app;
