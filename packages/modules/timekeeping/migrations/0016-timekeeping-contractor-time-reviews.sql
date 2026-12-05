CREATE TABLE timekeeping.contractor_time_reviews (
  organization_id uuid NOT NULL,
  engagement_id uuid NOT NULL,
  work_date date NOT NULL,
  outcome text NOT NULL CHECK (outcome IN ('approved', 'correction_requested')),
  reason text NOT NULL CHECK (char_length(btrim(reason)) BETWEEN 1 AND 2000),
  reviewed_at timestamptz NOT NULL,
  reviewed_by text NOT NULL,
  PRIMARY KEY (organization_id, engagement_id, work_date),
  FOREIGN KEY (organization_id, engagement_id, work_date)
    REFERENCES timekeeping.contractor_time_records (organization_id, engagement_id, work_date) ON DELETE CASCADE
);

ALTER TABLE timekeeping.contractor_time_reviews ENABLE ROW LEVEL SECURITY;
ALTER TABLE timekeeping.contractor_time_reviews FORCE ROW LEVEL SECURITY;
CREATE POLICY organization_isolation ON timekeeping.contractor_time_reviews
  USING (organization_id = nullif(current_setting('app.organization_id', true), '')::uuid)
  WITH CHECK (organization_id = nullif(current_setting('app.organization_id', true), '')::uuid);
GRANT SELECT, INSERT ON timekeeping.contractor_time_reviews TO wyatt_app;
