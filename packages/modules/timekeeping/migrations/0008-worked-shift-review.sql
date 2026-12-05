CREATE TABLE timekeeping.worked_shift_reviews (
  organization_id uuid NOT NULL,
  worked_shift_id uuid NOT NULL,
  reviewer_principal_id text NOT NULL CHECK (length(btrim(reviewer_principal_id)) > 0),
  decision text NOT NULL,
  reason text,
  reviewed_at timestamptz NOT NULL,
  PRIMARY KEY (organization_id, worked_shift_id),
  FOREIGN KEY (organization_id, worked_shift_id)
    REFERENCES timekeeping.worked_shifts(organization_id, id) ON DELETE CASCADE,
  CHECK (
    (decision = 'approved' AND reason IS NULL)
    OR (decision = 'returned' AND reason IS NOT NULL AND length(btrim(reason)) > 0 AND reason !~ '[[:cntrl:]]')
  )
);

ALTER TABLE timekeeping.worked_shift_reviews ENABLE ROW LEVEL SECURITY;
ALTER TABLE timekeeping.worked_shift_reviews FORCE ROW LEVEL SECURITY;
CREATE POLICY timekeeping_worked_shift_review_scope ON timekeeping.worked_shift_reviews
  USING (organization_id = NULLIF(current_setting('app.organization_id', true), '')::uuid)
  WITH CHECK (organization_id = NULLIF(current_setting('app.organization_id', true), '')::uuid);

GRANT SELECT, INSERT ON timekeeping.worked_shift_reviews TO wyatt_app;
