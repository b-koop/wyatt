ALTER TABLE workforce.cross_border_work_review_tasks
  ADD COLUMN response_due_at timestamptz,
  ADD COLUMN responded_at timestamptz,
  ADD COLUMN response text,
  ADD CONSTRAINT local_work_review_response CHECK ((responded_at IS NULL) = (response IS NULL));

GRANT UPDATE (response_due_at, responded_at, response, reviewer_principal_id) ON workforce.cross_border_work_review_tasks TO wyatt_app;
