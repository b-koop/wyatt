ALTER TABLE workforce.aggregate_action_reviews
  ADD COLUMN automated_assessment jsonb,
  ADD COLUMN automated_assessed_at timestamptz,
  ADD CHECK ((automated_assessment IS NULL) = (automated_assessed_at IS NULL));

GRANT UPDATE (automated_assessment, automated_assessed_at) ON workforce.aggregate_action_reviews TO wyatt_app;
