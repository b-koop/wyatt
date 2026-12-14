CREATE TABLE workforce.aggregate_action_reviews (
  organization_id uuid NOT NULL,
  report_id uuid NOT NULL,
  proposal_reference text NOT NULL,
  submitted_by text NOT NULL,
  submitted_at timestamptz NOT NULL,
  human_review_reference text,
  human_reviewer text,
  legal_review_reference text,
  legal_reviewer text,
  PRIMARY KEY (organization_id, report_id),
  CHECK ((human_review_reference IS NULL) = (human_reviewer IS NULL)),
  CHECK ((legal_review_reference IS NULL) = (legal_reviewer IS NULL)),
  CHECK (human_reviewer <> submitted_by AND legal_reviewer <> submitted_by AND human_reviewer <> legal_reviewer)
);
ALTER TABLE workforce.aggregate_action_reviews ENABLE ROW LEVEL SECURITY;
ALTER TABLE workforce.aggregate_action_reviews FORCE ROW LEVEL SECURITY;
CREATE POLICY aggregate_action_reviews_scope ON workforce.aggregate_action_reviews
  USING (organization_id = nullif(current_setting('app.organization_id', true), '')::uuid);
GRANT SELECT, INSERT ON workforce.aggregate_action_reviews TO wyatt_app;
GRANT UPDATE (human_review_reference, human_reviewer, legal_review_reference, legal_reviewer) ON workforce.aggregate_action_reviews TO wyatt_app;
